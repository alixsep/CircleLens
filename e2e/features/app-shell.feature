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

  Scenario: The inspector starts closed and can be expanded
    Given I start with a fresh browser graph
    When I open the English workspace
    Then the inspector should be collapsed
    When I expand the inspector
    Then the inspector content should be expanded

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
    Then the inspector should not overflow horizontally

  Scenario: Wide-screen user docks the inspector to a side and keeps it there
    Given I start with a fresh browser graph
    When I open the English workspace
    And I open network analysis
    And I dock the inspector to the "left"
    Then the inspector should be docked on the "left"
    When I reload the English workspace
    And I open network analysis
    Then the inspector should be docked on the "left"

  Scenario: Phones keep the inspector at the bottom even with a saved side dock
    Given I start with a fresh browser graph
    And I prefer the inspector docked on the "right"
    And I use a mobile viewport
    When I open the English workspace
    And I open network analysis
    Then the mobile bottom inspector should remain inside the viewport
