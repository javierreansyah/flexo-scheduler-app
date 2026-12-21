import { expect, test } from "@playwright/test";

test("zero layout shift across input tabs, sidebar state changes, and schedule views", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");

  // Top-level landmarks: header and footer sit outside main
  await expect(page.locator("main > header")).toHaveCount(0);
  await expect(page.locator("main > footer")).toHaveCount(0);
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);

  const docY = (locator: ReturnType<typeof page.locator>) =>
    locator.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);

  const schedule = page.locator(".schedule-results");
  const metrics = page.locator('[data-slot="metrics"]');
  const optimize = page.getByRole("button", { name: "Optimize", exact: true });
  const footer = page.locator(".product-footer");

  const initialScheduleY = await docY(schedule);
  const initialMetricsY = await docY(metrics);
  const initialOptimizeY = await docY(optimize);
  const initialFooterY = await docY(footer);

  // Switching across all 5 input tabs causes 0px vertical shift
  for (const name of ["Machines", "Colors", "Changeovers", "Project", "Jobs"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    expect(await docY(schedule)).toBeCloseTo(initialScheduleY, 0);
    expect(await docY(metrics)).toBeCloseTo(initialMetricsY, 0);
    expect(await docY(footer)).toBeCloseTo(initialFooterY, 0);
  }

  // Loading Industry Example causes 0px vertical shift of ScheduleResults or Optimize button
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("menuitem", { name: "Industry Example" }).click();
  expect(await docY(schedule)).toBeCloseTo(initialScheduleY, 0);
  expect(await docY(optimize)).toBeCloseTo(initialOptimizeY, 0);

  // Selecting Custom preset (expands 9 fields in Project tab) causes 0px shift
  await page.getByRole("combobox", { name: "Speed Preset" }).click();
  await page.getByRole("option", { name: "Custom", exact: true }).click();
  await page.getByRole("tab", { name: "Project", exact: true }).click();
  expect(await docY(schedule)).toBeCloseTo(initialScheduleY, 0);
  expect(await docY(optimize)).toBeCloseTo(initialOptimizeY, 0);
  await page.getByRole("tab", { name: "Jobs", exact: true }).click();

  // Selecting a row does not shift Add Job button horizontally
  const addJobX = (await page
    .getByRole("button", { name: "Add Job", exact: true })
    .boundingBox())!.x;
  await page.getByLabel("Select row 1", { exact: true }).check();
  expect(
    (await page
      .getByRole("button", { name: "Add Job", exact: true })
      .boundingBox())!.x,
  ).toBeCloseTo(addJobX, 0);
  await page.getByLabel("Select row 1", { exact: true }).uncheck();

  // Switching tabs preserves filter and changeover display unit
  await page.getByLabel("Search Table").fill("10");
  await page.getByRole("tab", { name: "Changeovers", exact: true }).click();
  await page.getByRole("combobox", { name: "Transition time unit" }).click();
  await page.getByRole("option", { name: "Hours", exact: true }).click();
  await page.getByRole("tab", { name: "Jobs", exact: true }).click();
  await expect(page.getByLabel("Search Table")).toHaveValue("10");
  await page.getByRole("button", { name: "Clear filter" }).click();
  await expect(page.getByLabel("Search Table")).toHaveValue("");
  await page.getByRole("tab", { name: "Changeovers", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Transition time unit" }),
  ).toHaveText("Hours");
  await page.getByRole("tab", { name: "Jobs", exact: true }).click();

  // Replacing a populated project opens a custom modal dialog
  await page.getByRole("button", { name: "New", exact: true }).click();
  const replaceDialog = page.getByRole("dialog", {
    name: "Replace Current Project?",
  });
  await expect(replaceDialog).toBeVisible();
  await replaceDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(replaceDialog).toBeHidden();

  // Running Optimize does not shift Optimize button, metrics, or footer
  await page.getByRole("combobox", { name: "Speed Preset" }).click();
  await page.getByRole("option", { name: "Quick", exact: true }).click();
  await optimize.click();
  await expect(page.locator(".job-bar").first()).toBeVisible({
    timeout: 30000,
  });
  expect(await docY(optimize)).toBeCloseTo(initialOptimizeY, 0);
  expect(await docY(metrics)).toBeCloseTo(initialMetricsY, 0);
  expect(await docY(footer)).toBeCloseTo(initialFooterY, 0);

  // Switching Schedule views (Timeline <-> Table) and view modes causes 0px shift
  const exportX = (await page
    .getByRole("button", { name: "Export Schedule CSV" })
    .boundingBox())!.x;
  await page.getByRole("tab", { name: "Table", exact: true }).click();
  expect(await docY(metrics)).toBeCloseTo(initialMetricsY, 0);
  expect(await docY(footer)).toBeCloseTo(initialFooterY, 0);
  expect(
    (await page
      .getByRole("button", { name: "Export Schedule CSV" })
      .boundingBox())!.x,
  ).toBeCloseTo(exportX, 0);
  await page.getByRole("tab", { name: "Timeline", exact: true }).click();
  expect(await docY(metrics)).toBeCloseTo(initialMetricsY, 0);

  // Clicking a job bar opens inline details without shifting metrics/footer
  await page.locator(".job-bar").first().click();
  await expect(
    page.getByRole("region", { name: "Selected job details" }),
  ).toBeVisible();
  expect(await docY(metrics)).toBeCloseTo(initialMetricsY, 0);
  expect(await docY(footer)).toBeCloseTo(initialFooterY, 0);
  await page.getByRole("button", { name: "Close job details" }).click();
});

test("mobile 2D sticky matrix headers stay above scrolled rows and schedule rows stay single-line", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("menuitem", { name: "Industry Example" }).click();

  // Changeovers 2D sticky check: scroll BOTH vertically and horizontally
  await page.getByRole("tab", { name: "Changeovers", exact: true }).click();
  const matrixScroll = page.getByRole("region", {
    name: "Scrollable changeover matrix",
  });
  await matrixScroll.evaluate((el) => {
    el.scrollTop = 120;
    el.scrollLeft = 100;
  });
  const corner = page.getByRole("columnheader", { name: "From / To" });
  expect(
    await corner.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(
        document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        ),
      );
    }),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("mobile-changeovers-scrolled.png"),
  });

  // Optimize and verify mobile Schedule Table rows stay compact single-line (44px)
  await page.getByRole("combobox", { name: "Speed Preset" }).click();
  await page.getByRole("option", { name: "Quick", exact: true }).click();
  await page.getByRole("button", { name: "Optimize", exact: true }).click();
  await expect(page.locator(".job-bar").first()).toBeVisible({
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Timeline view" }).click();
  await page.getByRole("menuitem", { name: "Scroll", exact: true }).click();
  expect(
    (await page.locator('[data-slot="slider"]').boundingBox())!.width,
  ).toBeGreaterThanOrEqual(100);
  await page.getByRole("tab", { name: "Table", exact: true }).click();
  const scheduleRow = page
    .getByRole("region", { name: "Schedule Table" })
    .locator('[data-slot="table-body"] [data-slot="table-row"]')
    .filter({ has: page.locator("td") })
    .first();
  expect((await scheduleRow.boundingBox())!.height).toBeCloseTo(44, 0);
  await page
    .locator(".schedule-results")
    .screenshot({ path: testInfo.outputPath("mobile-schedule-table.png") });
});
