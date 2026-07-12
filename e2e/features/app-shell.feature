Feature: App shell and localization

  Scenario: Visitor opens the default workspace
    Given I start with a fresh browser graph
    When I open the English workspace
    Then I should see the English workspace shell

  Scenario: Visitor opens the Persian workspace
    Given I start with a fresh browser graph
    When I open the Persian workspace
    Then I should see the Persian workspace shell in right-to-left mode

  Scenario: Persian analysis copy remains inside the inspector
    Given I start with a fresh browser graph
    When I open the Persian workspace
    And I open Persian network analysis
    Then the localized analysis should remain inside the inspector

  Scenario: The bottom inspector starts closed and can be expanded
    Given I start with a fresh browser graph
    When I open the English workspace
    Then the bottom inspector should be collapsed
    When I expand the bottom inspector
    Then the bottom inspector content should be expanded

  Scenario: User changes the workspace language from the top bar
    Given I start with a fresh browser graph
    When I open the English workspace
    And I choose French from the language menu
    Then I should see the French workspace shell

  Scenario: User can open the project repository from the top bar
    Given I start with a fresh browser graph
    When I open the English workspace
    Then the GitHub topbar link should open the CircleLens repository

  Scenario: Mobile user keeps canvas-first workspace controls
    Given I start with a fresh browser graph
    And I use a mobile viewport
    When I open the English workspace
    Then the mobile top bar controls should remain available
    When I open network analysis
    Then the mobile bottom inspector should remain inside the viewport

  Scenario: Tablet inspector keeps sane width without page-level horizontal scrolling
    Given I start with a fresh browser graph
    And I use a tablet viewport
    When I open the English workspace
    And I add a new person from the top bar
    Then the bottom inspector should not overflow horizontally
