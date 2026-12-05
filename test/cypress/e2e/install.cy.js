/// <reference types="cypress" />

// Copyright (c) 2023 Heiko Lübbe
// This software is licensed under the MIT License.
// For the full license text, see the LICENSE file in the project root or visit https://opensource.org/licenses/MIT
//
// Cypress automated Joomla 4 and 5 multilingual installation with five languages + module installation and configuration
//
// Inspired from https://github.com/joomla/joomla-cms/blob/5.0-dev/tests/System/integration/install/Installation.cy.js

// based on npm joomla-cypress, import type definitions for Cypress object "cy"
import "joomla-cypress";

const major = parseInt(Cypress.expose("joomla_version"), 10);

// joomla-cypress installJoomlaMultilingualSite() waits only 30 seconds for #installCongrat after installing the
// languages, but downloading the four language packs from downloads.joomla.org can take more than one minute
Cypress.Commands.overwriteQuery("get", function (originalFn, selector, options = {}) {
  if (selector === "#installCongrat") {
    options = { ...options, timeout: 300000 };
  }
  return originalFn.call(this, selector, options);
});

describe(`Install Joomla ${major} and module zitat-service`, () => {
  it("Install Joomla and module zitat-service", function () {
    if (major === 3) {
      // for Joomla 3.* user Cypress 'native' installation
      const languages = { "German": "de-DE", "Japanese": "ja-JP", "Spanish": "es-ES", "Ukrainian": "uk-UA" };

      // load installation page
      cy.visit("installation/index.php");

      // Select en-GB as installation language
      // This element <select#jform_language.chzn-select-deselect> is not visible because it has CSS property: display: none
      // cy.get('#jform_language').select('English (United Kingdom)')
      cy.get("#jform_language").select("English (United Kingdom)", {
        force: true,
      });

      // 1st screen: fill sitename
      cy.get("#jform_site_name").type(Cypress.expose("sitename"));
      // fill admin
      cy.get("#jform_admin_user").type(Cypress.expose("username"));
      cy.get("#jform_admin_password").type(Cypress.expose("password"));
      cy.get("#jform_admin_password2").type(Cypress.expose("password"));
      cy.get("#jform_admin_email").type(Cypress.expose("email"));

      // click Next
      cy.get("a.btn.btn-primary", { timeout: 30000 }).first().click();

      // 2nd screen: database
      cy.get("#jform_db_host").clear().type(Cypress.expose("db_host"));
      cy.get("#jform_db_user").type(Cypress.expose("db_user"));
      cy.get("#jform_db_pass").type(Cypress.expose("db_password"));
      cy.get("#jform_db_name").clear().type(Cypress.expose("db_name"));

      // click Next
      cy.get("a.btn.btn-primary", { timeout: 30000 }).first().click();

      // 3rd screen
      // click Next
      cy.get("a.btn.btn-primary", { timeout: 30000 }).first().click();

      // 4th screen
      // install additional languages
      cy.get("a#instLangs.btn.btn-primary", { timeout: 30000 }).click();

      // 5th screen
      Object.keys(languages).forEach((language) => {
        // exact match, as e.g. "German" is also contained in "German, Austria"
        cy.contains("label", new RegExp(`^\\s*${language}\\s*$`)).click();
      });
      // click Next
      cy.get("a.btn.btn-primary", { timeout: 30000 }).first().click();

      // 6th screen
      // all languages must be installed, Joomla 3 skips a failed download or installation with a message only
      Object.values(languages).forEach((tag) => {
        cy.get(`input[name="administratorlang"][value="${tag}"]`, { timeout: 120000 }).should("exist");
        cy.get(`input[name="frontendlang"][value="${tag}"]`).should("exist");
      });
      // activate multi language
      // This element <input#jform_activateMultilanguage> is not visible because it has CSS property: display: none
      // cy.get('#jform_activateMultilanguage0', { timeout: 60000, force: true }).check()
      cy.get('label[for="jform_activateMultilanguage0"]', {
        timeout: 60000,
      }).click();

      // click Next
      cy.get("a.btn.btn-primary", { timeout: 30000 }).first().click();

      // 7th screen
      // delete installation directory
      cy.get(".btn.btn-warning", { timeout: 30000 }).click();

      // do admin login
      cy.visit("administrator/index.php");
      cy.get("#mod-login-username").type(Cypress.expose("username"));
      cy.get("#mod-login-password").type(Cypress.expose("password"));
      cy.get("button.btn.btn-primary.btn-block.btn-large.login-button").click();

      // install module
      cy.visit("administrator/index.php?option=com_installer#folder");
      cy.get("#install_directory", { force: true })
        .clear()
        .type("/quote_joomla/src");
      cy.get("#installbutton_directory").click();

      // configure module 1/3 - open Module tab
      cy.visit("administrator/index.php?option=com_modules");
      cy.get("a").contains("zitat-service.de").click();
      // This element <select#jform_published.chzn-color-state> is not visible because it has CSS property: display: none
      cy.get("#jform_published.chzn-color-state").select("Published", {
        force: true,
      });

      // configure module 2/3 - choose position-7
      cy.get("#jform_position + .chzn-container").click();
      cy.get(".chzn-drop .chzn-results li").contains("position-7").click();

      // configure module 3/3 - Menu assignment tab
      cy.get('a[href="#assignment"]').click();
      // cy.get('#jform_assignment').select('On all pages')
      // This element <select#jform_assignment> is not visible because it has CSS property: display: none
      // ChatGPT "Joomla 3.10 uses a JavaScript library called "Chosen" to enhance <select> dropdowns
      //          in the administration area. The "Chosen" library transforms standard select boxes into more
      //          user-friendly dropdowns. Understanding this can help us create the right Cypress commands." :)
      cy.get("#jform_assignment + .chzn-container").click();
      cy.get(".chzn-drop .chzn-results li").contains("On all pages").click();
      // Save & Close
      cy.get("button.btn.btn-small.button-save").click();
    } else {
      // starting with Joomla 4 use NPM joomla-cypress

      let config = {
        joomla_version: major,
        sitename: Cypress.expose("sitename"),
        name: Cypress.expose("name"),
        username: Cypress.expose("username"),
        password: Cypress.expose("password"),
        email: Cypress.expose("email"),
        db_type: Cypress.expose("db_type"),
        db_host: Cypress.expose("db_host"),
        db_user: Cypress.expose("db_user"),
        db_password: Cypress.expose("db_password"),
        db_name: Cypress.expose("db_name"),
        db_prefix: Cypress.expose("db_prefix"),
      };

      let languages = ["German", "Japanese", "Spanish", "Ukrainian"];

      cy.installJoomlaMultilingualSite(config, languages);

      cy.doAdministratorLogin(config.username, config.password);

      // from Joomla version 5.1 onward, we need to disable the Guided Tour to ensure that subsequent visuals remain unobstructed.
      if (major >= 5) {
        cy.visit("administrator");
        cy.cancelTour();
      }

      // install multilingual sample data
      cy.visit("administrator");
      cy.get('button[data-type="multilang"]').click();
      cy.get("#system-message-container .alert-message", {
        timeout: 30000,
      }).should("contain", "Sample data installed.");

      // added to visit admin
      cy.visit("administrator");
      cy.disableStatistics();

      cy.setErrorReportingToDevelopment();

      cy.installExtensionFromFolder("/quote_joomla/src"); // as mounted in docker image

      cy.publishModule("zitat-service.de");

      cy.displayModuleOnAllPages("zitat-service.de");
      // not using joomla-cypress setModulePosition(), as with Joomla 6.2 cy.contains() first finds the hidden <option>
      cy.visit("administrator/index.php?option=com_modules");
      cy.searchForItem("zitat-service.de");
      cy.get("tr.row0 .has-context a").click();
      cy.get("joomla-field-fancy-select").click({ force: true });
      cy.get('.choices__item--choice[data-value="sidebar-right"]').first().click({ force: true });
      cy.clickToolbarButton("save & close");
      cy.checkForSystemMessage("saved");

      cy.doAdministratorLogout();
    }

    // show the module zitat-service at home page
    cy.visit("/");

    // first test in asynchron mode
    cy.get("#zitat-service").should("not.be.empty");
    cy.get("#zitat-service .quote").should("exist").and("not.be.empty");
    cy.get("#zitat-service .quote .quotation")
      .should("exist")
      .and("not.be.empty");
  });
});
