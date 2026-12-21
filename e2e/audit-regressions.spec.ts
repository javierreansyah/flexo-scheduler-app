import { test, expect } from "@playwright/test";
test("invalid settings preserve the last valid saved project", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Project actions", exact: true })
    .click();
  await page
    .getByRole("menuitem", { name: "Industry Example", exact: true })
    .click();
  await page.getByRole("tab", { name: "Project", exact: true }).click();
  await expect(page.getByText("Saved locally", { exact: true })).toBeVisible();
  await page.getByLabel("Random Seed", { exact: true }).fill("");
  await expect(
    page.getByText("Autosave unavailable", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Job ID row 1", { exact: true })).toHaveValue(
    "1",
  );
});
test("failed restore leaves the stored copy intact", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Project", exact: true }).click();
  await expect(page.getByText("Saved locally", { exact: true })).toBeVisible();
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("keyval-store");
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("keyval", "readwrite");
        tx.objectStore("keyval").put(
          { version: 99, marker: "preserve" },
          "flexo-project-v1",
        );
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  });
  await page.reload();
  await expect(page.locator("#workspace [role=alert]")).toContainText(
    "preserved",
  );
  expect(
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const request = indexedDB.open("keyval-store");
          request.onsuccess = () => {
            const db = request.result;
            const get = db
              .transaction("keyval")
              .objectStore("keyval")
              .get("flexo-project-v1");
            get.onsuccess = () => {
              resolve(get.result.marker);
              db.close();
            };
          };
        }),
    ),
  ).toBe("preserve");
});
test("deleting above a selected job clears the selection", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Project actions", exact: true })
    .click();
  await page
    .getByRole("menuitem", { name: "Industry Example", exact: true })
    .click();
  await page.getByLabel("Select row 2", { exact: true }).check();
  await page.getByRole("button", { name: "Delete row 1", exact: true }).click();
  await expect(
    page.getByLabel("Select row 2", { exact: true }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("button", { name: "Delete 1 selected", exact: true }),
  ).toHaveCount(0);
});

test("switching input tabs renders tabpanels immediately with no extra script requests", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("tab", { name: "Jobs", exact: true }),
  ).toBeEnabled();
  const scriptRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scriptRequests.push(request.url());
  });
  for (const [name, role, target] of [
    ["Machines", "button", "Add Machine"],
    ["Colors", "table", "Colors"],
    ["Changeovers", "table", "Ink transition time matrix"],
    ["Project", "region", "Horizon graph"],
    ["Jobs", "button", "Add Job"],
  ] as const) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
    await expect(
      page.getByRole(role, { name: target, exact: true }),
    ).toBeVisible();
  }
  expect(scriptRequests).toEqual([]);
});

test("data grid filter ignores hidden internal row index", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("New Job ID", { exact: true }).fill("Alpha");
  await page.getByLabel("New Quantity", { exact: true }).fill("222");
  await page.getByLabel("New Quantity", { exact: true }).press("Enter");
  await page.getByLabel("New Job ID", { exact: true }).fill("Beta");
  await page.getByLabel("New Quantity", { exact: true }).fill("333");
  await page.getByLabel("New Quantity", { exact: true }).press("Enter");
  await page.getByLabel("Search Table").fill("1");
  await expect(page.getByText("0 of 2 rows", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Job ID row 2", { exact: true })).toHaveCount(0);
});
