// Kör mot `npm run preview`.
// PLAYWRIGHT_PACKAGE pekar på en package.json där playwright finns.
// SETTINGS_PATH är en inställningsfil. Utan den skapas en neutral fil.
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT_PACKAGE ?? import.meta.url)('playwright');

const baseUrl = process.env.VANOR_URL ?? 'http://127.0.0.1:4173/vanor/';
const artifactDir = process.env.ARTIFACT_DIR ?? '';

function neutralSettings() {
  return {
    formatVersion: 2,
    habits: [
      { id: 'pass', name: 'Pass', icon: 'weights', color: '#0f6e6a', type: 'workout' },
      { id: 'vatten', name: 'Vatten', icon: 'drop', color: '#1f4e8c', type: 'check' },
      { id: 'lasa', name: 'Läsa', icon: 'book', color: '#5a4d86', type: 'check' },
      { id: 'glas', name: 'Glas', icon: 'glass', color: '#b23a5a', type: 'check' },
      { id: 'runda', name: 'Runda', icon: 'foot', color: '#3d6b4f', type: 'check' },
    ],
    workout: {
      instruction: 'Gör övningarna i ordning.',
      rounds: 2,
      exercises: [
        { id: 'a', name: 'Övning A', reps: 10 },
        { id: 'b', name: 'Övning B', reps: 8 },
      ],
    },
  };
}

const settingsPath =
  process.env.SETTINGS_PATH ??
  path.join(mkdtempSync(path.join(tmpdir(), 'vanor-')), 'installning.json');
if (!process.env.SETTINGS_PATH) {
  await writeFile(settingsPath, `${JSON.stringify(neutralSettings(), null, 2)}\n`);
}
const settings = JSON.parse(await readFile(settingsPath, 'utf8'));
const checkHabits = settings.habits.filter((habit) => habit.type === 'check');
const workoutHabit = settings.habits.find((habit) => habit.type === 'workout');

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 360, height: 800 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
});

const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  else console.log(`OK   ${name}`);
}

async function layout() {
  return page.evaluate(() => {
    const scroller = document.querySelector('[data-testid="calendar-scroll"]');
    const weeks = [...scroller.querySelectorAll('.week')];
    const box = scroller.getBoundingClientRect();
    const visible = weeks.filter((week) => {
      const rect = week.getBoundingClientRect();
      const top = Math.max(rect.top, box.top);
      const bottom = Math.min(rect.bottom, box.bottom);
      return bottom - top >= rect.height - 1;
    });
    const dayOverflow = [...scroller.querySelectorAll('.day')].filter(
      (day) => day.scrollWidth > day.clientWidth + 1,
    ).length;
    return {
      visibleWeeks: visible.length,
      pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      scrollerOverflow: scroller.scrollWidth - scroller.clientWidth,
      todayVisible: visible.some((week) => week.querySelector('[data-today="true"]')),
      dayOverflow,
    };
  });
}

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Inga vanor är importerade ännu.' }).waitFor();
  check('tomt läge visas', true);
  if (artifactDir) {
    await mkdir(artifactDir, { recursive: true });
    await page.screenshot({ path: path.join(artifactDir, 'screenshot_tomt_lage.png') });
  }

  await page.locator('[data-testid="import-file"]').setInputFiles(settingsPath);
  await page.getByRole('checkbox', { name: checkHabits[0].name }).waitFor();
  check('vanor importerade', await page.getByRole('button', { name: new RegExp(workoutHabit.name) }).isVisible());

  const imported = await layout();
  check('fyra veckor syns', imported.visibleWeeks === 4, JSON.stringify(imported));
  check('ingen horisontell sidscroll', imported.pageOverflow <= 1, String(imported.pageOverflow));
  check('kalendern scrollar inte i sidled', imported.scrollerOverflow <= 1, String(imported.scrollerOverflow));
  check('idag syns i fönstret', imported.todayVisible);
  check('dagsrutorna ryms', imported.dayOverflow === 0, String(imported.dayOverflow));

  for (const habit of checkHabits) {
    await page.getByRole('checkbox', { name: habit.name }).check();
  }
  await page.getByRole('button', { name: new RegExp(workoutHabit.name) }).click();
  await page.getByText(settings.workout.instruction).waitFor();
  const firstLocked = page.getByRole('checkbox', { name: `${settings.workout.exercises[0].name}, varv 2` });
  check('varv 2 är låst från start', !(await firstLocked.isEnabled()));

  for (let round = 1; round <= settings.workout.rounds; round += 1) {
    for (const exercise of settings.workout.exercises) {
      await page.getByRole('checkbox', { name: `${exercise.name}, varv ${round}` }).click();
    }
  }
  await page.getByText('Alla avbockningar är klara.').waitFor();
  await page.getByRole('button', { name: 'Tillbaka' }).click();
  await page.getByRole('button', { name: /Klar/ }).waitFor();

  const dotCount = await page.locator('[data-today="true"] .dot').count();
  check('en prick per vana', dotCount === settings.habits.length, String(dotCount));
  const filled = await layout();
  check('fyra veckor syns med prickar', filled.visibleWeeks === 4, JSON.stringify(filled));
  check('fortfarande ingen sidscroll', filled.pageOverflow <= 1 && filled.scrollerOverflow <= 1, JSON.stringify(filled));
  check('prickarna ryms i dagen', filled.dayOverflow === 0, String(filled.dayOverflow));
  if (artifactDir) {
    await page.screenshot({ path: path.join(artifactDir, 'screenshot_kalender_efter_import.png') });
  }

  await page.reload({ waitUntil: 'networkidle' });
  for (const habit of checkHabits) {
    check(`${habit.name} finns kvar`, await page.getByRole('checkbox', { name: habit.name }).isChecked());
  }
  await page.getByRole('button', { name: /Klar/ }).waitFor();

  await page.locator('[data-testid="restore-file"]').setInputFiles({
    name: 'trasig.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ formatVersion: 2, habits: [], workout: {}, days: {} }), 'utf8'),
  });
  await page.getByText('Backupfilen har fel format. Ingen data ändrades.').waitFor();
  check('ogiltig backup lämnar första vanan', await page.getByRole('checkbox', { name: checkHabits[0].name }).isChecked());

  const exportButton = page.getByRole('button', { name: 'Exportera backup' });
  check('ingen backup ännu', await page.getByText('Ingen backup ännu').isVisible());
  check('exportknappen är röd', (await exportButton.getAttribute('class'))?.includes('is-due') === true);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    exportButton.click(),
  ]);
  await page.getByText('Ingen backup ännu').waitFor({ state: 'hidden' });
  check('exportknappen är normal efter export', ((await exportButton.getAttribute('class')) ?? '').includes('is-due') === false);
  const filename = download.suggestedFilename();
  check('backupfilen är daterad', /^vanor-backup-\d{4}-\d{2}-\d{2}\.json$/.test(filename), filename);
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  check('backup har formatversion 2', backup.formatVersion === 2);
  check('backup innehåller vanorna', backup.habits.length === settings.habits.length);

  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Inga vanor är importerade ännu.' }).waitFor();

  await page.locator('[data-testid="import-file"]').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup), 'utf8'),
  });
  await page.getByRole('checkbox', { name: checkHabits[0].name }).waitFor();
  check('import av backup återställer vana', await page.getByRole('checkbox', { name: checkHabits[0].name }).isChecked());

  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-testid="import-file"]').setInputFiles(settingsPath);
  await page.getByRole('checkbox', { name: checkHabits[0].name }).waitFor();
  await page.locator('[data-testid="restore-file"]').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup), 'utf8'),
  });
  await page.getByRole('heading', { name: 'Ersätt sparade uppgifter?' }).waitFor();
  check('bekräftelse krävs före ersättning', !(await page.getByRole('checkbox', { name: checkHabits[0].name }).isChecked()));
  await page.getByRole('button', { name: 'Ersätt' }).click();
  await page.getByText('Backupen är återställd.').waitFor();
  check('återställd första vana', await page.getByRole('checkbox', { name: checkHabits[0].name }).isChecked());
  await page.getByRole('button', { name: /Klar/ }).waitFor();
} finally {
  await browser.close();
}

const failed = checks.filter((item) => !item.ok);
if (failed.length > 0) {
  console.error(JSON.stringify(failed, null, 2));
  process.exit(1);
}
console.log(`Alla ${checks.length} kontroller gick igenom.`);
