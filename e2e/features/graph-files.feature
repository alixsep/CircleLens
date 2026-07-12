Feature: Graph files and persistence

  Scenario: User imports a valid graph file
    Given I start with a fresh browser graph
    When I open the English workspace
    And I import a graph containing node "Mina"
    And I select graph node "Mina" from the canvas
    Then I should inspect node "Mina"

  Scenario: User is warned about an invalid graph file
    Given I start with a fresh browser graph
    When I open the English workspace
    And I try to import an invalid graph file
    Then I should see the invalid graph file warning

  Scenario: User is warned when an imported graph violates the schema
    Given I start with a fresh browser graph
    When I open the English workspace
    And I try to import a graph file with out-of-range metrics
    Then I should see the invalid graph file warning

  Scenario: User exports the current graph
    Given I open the English workspace with a saved graph named "Ava"
    When I export the graph
    Then the downloaded graph should contain node "Ava"

  Scenario: User saves a new contact and sees it after reload
    Given I start with a fresh browser graph
    When I open the English workspace
    And I add a new person from the top bar
    And I rename the selected node to "Nora"
    And I clear the graph canvas selection
    And I save the current layout from the app menu
    And I reload the workspace
    Then the saved browser graph should contain node "Nora"

  Scenario: Malformed saved browser data is preserved before the workspace renders
    Given my browser has a malformed saved graph
    When I open the English workspace
    Then I should see the English workspace shell
    And the malformed saved graph should be preserved for recovery
