Feature: Inspector person editor

  Scenario: User creates and rates a new contact
    Given I start with a fresh browser graph
    When I open the English workspace
    And I add "Ava" from the top bar
    And I set the selected node metric "Wealth (W)" to 4
    And I set the selected node metric "Social/Romantic (R)" to 5
    And I set the selected node metric "Status (S)" to 3
    Then the saved browser graph should contain node "Ava" with W 4, R 5, and S 3

  Scenario: User deletes a selected contact and can undo it
    Given I open the English workspace with a saved graph named "Ava"
    When I select graph node "Ava" from the canvas
    And I delete the selected person from the panel menu
    Then the saved browser graph should not contain node "Ava"
    And I should return to the network overview
    When I undo from the notification
    Then the saved browser graph should contain node "Ava"

  Scenario: The self node is protected
    Given I open the English workspace with two unconnected people "Me" and "Ava"
    When I select graph node "Me" from the canvas
    Then the self node name should be editable
    When I rename the selected node to "Alix"
    Then the saved browser graph should contain node "Alix"
    And the self node should not have a delete action
