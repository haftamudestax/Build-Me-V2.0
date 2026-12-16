
describe("Cookie consent", () => {
  const visitWithFreshConsent = () => {
    cy.clearCookies();

    cy.visit("/", {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.sessionStorage.clear();
      },
    });
  };

  const banner = () =>
    cy.contains("Your cookie choices").should("be.visible");

  const preferencesDialog = () =>
    cy.get('[role="dialog"]').filter(":visible");

  beforeEach(() => {
    visitWithFreshConsent();
  });

  describe("Cookie consent banner", () => {
    it("displays the banner on a first visit", () => {
      banner();

      cy.contains("button", "Reject all").should("be.visible");
      cy.contains("button", "Accept all").should("be.visible");
      cy.contains("button", "Manage preferences").should("be.visible");
    });

    it("allows the visitor to reject all optional cookies", () => {
      banner();

      cy.contains("button", "Reject all").click();

      cy.contains("Your cookie choices").should("not.exist");
    });

    it("allows the visitor to accept all cookies", () => {
      banner();

      cy.contains("button", "Accept all").click();

      cy.contains("Your cookie choices").should("not.exist");
    });

    it("does not display the banner again after consent is saved", () => {
      banner();

      cy.contains("button", "Accept all").click();

      cy.reload();

      cy.contains("Your cookie choices").should("not.exist");
    });

    it("keeps the rejected choice after reloading the page", () => {
      banner();

      cy.contains("button", "Reject all").click();

      cy.reload();

      cy.contains("Your cookie choices").should("not.exist");
    });
  });

  describe("Cookie preferences dialog", () => {
    it("opens when the visitor selects Manage preferences", () => {
      banner();

      cy.contains("button", "Manage preferences").click();

      preferencesDialog()
        .should("be.visible")
        .within(() => {
          cy.contains("Cookie preferences").should("be.visible");
          cy.contains("Analytics").should("be.visible");
        });
    });

    it("does not include push notification preferences", () => {
      banner();

      cy.contains("button", "Manage preferences").click();

      preferencesDialog().within(() => {
        cy.contains("Push notifications").should("not.exist");
      });
    });

    it("allows the visitor to save cookie preferences", () => {
      banner();

      cy.contains("button", "Manage preferences").click();

      preferencesDialog().within(() => {
        cy.contains("Analytics").should("be.visible");
        cy.contains("button", "Save preferences").click();
      });

      preferencesDialog().should("not.exist");
      cy.contains("Your cookie choices").should("not.exist");
    });

    it("allows the visitor to reject non-essential cookies from preferences", () => {
      banner();

      cy.contains("button", "Manage preferences").click();

      preferencesDialog().within(() => {
        cy.contains("button", "Reject non-essential").click();
      });

      preferencesDialog().should("not.exist");
      cy.contains("Your cookie choices").should("not.exist");
    });

    it("allows the visitor to close the preferences dialog", () => {
      banner();

      cy.contains("button", "Manage preferences").click();

      preferencesDialog().should("be.visible");

      cy.get('[aria-label="Close cookie preferences"]').click();

      preferencesDialog().should("not.exist");
    });
  });

  describe("Footer cookie settings", () => {
    it("makes cookie settings available after consent has been decided", () => {
      banner();

      cy.contains("button", "Accept all").click();

      cy.contains("button", "Cookie settings").should("be.visible");
    });

    it("reopens cookie preferences from the footer", () => {
      banner();

      cy.contains("button", "Accept all").click();

      cy.contains("button", "Cookie settings").click();

      preferencesDialog()
        .should("be.visible")
        .within(() => {
          cy.contains("Cookie preferences").should("be.visible");
          cy.contains("Analytics").should("be.visible");
        });
    });

    it("keeps footer cookie settings available after changing consent", () => {
      banner();

      cy.contains("button", "Reject all").click();

      cy.contains("button", "Cookie settings").should("be.visible");

      cy.contains("button", "Cookie settings").click();

      preferencesDialog().should("be.visible");
    });
  });

  describe("Cookie policy", () => {
    it("allows visitors to navigate to the cookie policy page", () => {
      cy.visit("/cookie-policy");

      cy.location("pathname").should("eq", "/cookie-policy");
    });
  });
});
