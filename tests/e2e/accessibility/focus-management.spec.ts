import { expect, test, type Locator, type Page } from "@playwright/test";

import { getBuiltContentTestRoutes } from "../../shared/routes";

const homeRoutes = getBuiltContentTestRoutes().filter(
  (route) => route.kind === "page" && route.id === "home",
);

const DESKTOP_VIEWPORT = {
  width: 1440,
  height: 900,
};

const MOBILE_VIEWPORT = {
  width: 390,
  height: 844,
};

function getLanguageSwitcherTrigger(page: Page): Locator {
  return page
    .locator("[data-site-header]")
    .locator("button[data-language-switcher]")
    .filter({ visible: true });
}

function getMobileNavigationTrigger(page: Page): Locator {
  return page.locator("button[data-mobile-navigation-trigger]");
}

async function visit(page: Page, pathname: string) {
  const response = await page.goto(pathname);

  expect(response?.status()).toBe(200);
}

async function expectFocusWithin(dialog: Locator) {
  await expect
    .poll(() =>
      dialog.evaluate((element) => element.contains(document.activeElement)),
    )
    .toBe(true);
}

async function expectNoHiddenFocusedElement(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const active = document.activeElement;

        if (
          !active ||
          active === document.body ||
          active === document.documentElement
        ) {
          return false;
        }

        if (!(active instanceof HTMLElement)) {
          return false;
        }

        const styles = getComputedStyle(active);

        return (
          active.getClientRects().length === 0 ||
          styles.display === "none" ||
          styles.visibility === "hidden" ||
          styles.visibility === "collapse" ||
          active.closest('[aria-hidden="true"], [inert]') !== null
        );
      }),
    )
    .toBe(false);
}

async function openDialogWithKeyboard(
  page: Page,
  trigger: Locator,
): Promise<Locator> {
  await expect(trigger).toHaveCount(1);
  await expect(trigger).toBeVisible();
  await expect(trigger).toBeEnabled();
  await expect(trigger).toHaveAccessibleName(/\S/);

  await trigger.focus();

  await expect(trigger).toBeFocused();

  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog");

  await expect(dialog).toHaveCount(1);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName(/\S/);
  await expect(dialog).toHaveAttribute("aria-modal", "true");

  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  await expectFocusWithin(dialog);
  await expectNoHiddenFocusedElement(page);

  return dialog;
}

async function expectFocusTrap(
  page: Page,
  dialog: Locator,
  direction: "forward" | "reverse",
) {
  const key = direction === "forward" ? "Tab" : "Shift+Tab";

  const focusableElements = dialog
    .locator(
      [
        "a[href]",
        "button:not([disabled])",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        '[tabindex]:not([tabindex="-1"])',
      ].join(", "),
    )
    .filter({ visible: true });

  const count = await focusableElements.count();

  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count + 2; index++) {
    await page.keyboard.press(key);

    await expectFocusWithin(dialog);
    await expectNoHiddenFocusedElement(page);
  }
}

async function expectEscapeDismissal(
  page: Page,
  dialog: Locator,
  trigger: Locator,
) {
  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();

  await expect(page.getByRole("dialog")).toHaveCount(0);

  await expect(trigger).toBeFocused();

  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await expectNoHiddenFocusedElement(page);
}

test.describe("Focus management @a11y", () => {
  for (const mode of ["desktop", "mobile"] as const) {
    test.describe(`${mode} language switcher`, () => {
      test.use({
        viewport: mode === "desktop" ? DESKTOP_VIEWPORT : MOBILE_VIEWPORT,

        isMobile: mode === "mobile",
        hasTouch: mode === "mobile",
      });

      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({
          reducedMotion: "reduce",
        });
      });

      for (const route of homeRoutes) {
        test(`${route.locale} | keyboard opening and focus restoration`, async ({
          page,
        }) => {
          await visit(page, route.pathname);

          const trigger = getLanguageSwitcherTrigger(page);

          const dialog = await openDialogWithKeyboard(page, trigger);

          await expectEscapeDismissal(page, dialog, trigger);
        });

        test(`${route.locale} | bidirectional focus trap`, async ({ page }) => {
          await visit(page, route.pathname);

          const trigger = getLanguageSwitcherTrigger(page);

          const dialog = await openDialogWithKeyboard(page, trigger);

          await test.step("Forward keyboard navigation", async () => {
            await expectFocusTrap(page, dialog, "forward");
          });

          await test.step("Reverse keyboard navigation", async () => {
            await expectFocusTrap(page, dialog, "reverse");
          });

          await expectEscapeDismissal(page, dialog, trigger);
        });

        test(`${route.locale} | repeated language switcher interaction`, async ({
          page,
        }) => {
          await visit(page, route.pathname);

          const trigger = getLanguageSwitcherTrigger(page);

          for (let iteration = 0; iteration < 3; iteration++) {
            const dialog = await openDialogWithKeyboard(page, trigger);

            await expectEscapeDismissal(page, dialog, trigger);
          }
        });
      }
    });
  }

  test.describe("Responsive navigation focus", () => {
    test.use({
      viewport: MOBILE_VIEWPORT,
    });

    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({
        reducedMotion: "reduce",
      });
    });

    for (const route of homeRoutes) {
      test(`${route.locale} | preserves valid focus across navigation breakpoints`, async ({
        page,
      }) => {
        await visit(page, route.pathname);

        const header = page.locator("[data-site-header]");

        await expect(header).toHaveCount(1);

        const mobileTrigger = getMobileNavigationTrigger(page);

        const desktopNavigation = page.locator("[data-desktop-navigation]");

        const dialog =
          await test.step("Open mobile navigation using keyboard", async () => {
            const mobileDialog = await openDialogWithKeyboard(
              page,
              mobileTrigger,
            );

            await expect(mobileDialog.getByRole("navigation")).toHaveCount(1);

            return mobileDialog;
          });

        await test.step("Resize viewport to desktop", async () => {
          await page.setViewportSize(DESKTOP_VIEWPORT);

          await expect(dialog).toBeHidden();

          await expect(page.getByRole("dialog")).toHaveCount(0);

          await expect(desktopNavigation).toBeVisible();

          await expect(mobileTrigger).toBeHidden();

          await expect(getLanguageSwitcherTrigger(page)).toBeVisible();

          await expectNoHiddenFocusedElement(page);
        });

        await test.step("Return to mobile viewport", async () => {
          await page.setViewportSize(MOBILE_VIEWPORT);

          await expect(desktopNavigation).toBeHidden();

          await expect(page.getByRole("dialog")).toHaveCount(0);

          await expect(mobileTrigger).toBeVisible();

          await expect(mobileTrigger).toBeEnabled();

          await expect(mobileTrigger).toHaveAttribute("aria-expanded", "false");

          await expectNoHiddenFocusedElement(page);
        });

        await test.step("Verify language switcher after resizing", async () => {
          const trigger = getLanguageSwitcherTrigger(page);

          const languageDialog = await openDialogWithKeyboard(page, trigger);

          await expectEscapeDismissal(page, languageDialog, trigger);
        });

        await test.step("Verify mobile navigation after resizing", async () => {
          const reopenedDialog = await openDialogWithKeyboard(
            page,
            mobileTrigger,
          );

          await expectEscapeDismissal(page, reopenedDialog, mobileTrigger);
        });
      });
    }
  });
});
