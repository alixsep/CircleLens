Feature: Bottom inspector person editor

  Scenario: User creates and rates a new contact
    Given I start with a fresh browser graph
    When I open the English workspace
    And I add a new person from the top bar
    And I rename the selected node to "Ava"
    And I set the selected node metric "Wealth (W)" to 4
    And I set the selected node metric "Social/Romantic (R)" to 5
    And I set the selected node metric "Status (S)" to 3
    Then the saved browser graph should contain node "Ava" with W 4, R 5, and S 3

  Scenario: A person with no relationships shows an empty connection list
    Given I open the English workspace with a saved graph named "Solo"
    When I select graph node "Solo" from the canvas
    Then I should see the node inspector empty connections message

  Scenario: User deletes a selected contact after confirmation
    Given I open the English workspace with a saved graph named "Ava"
    When I select graph node "Ava" from the canvas
    And I confirm deleting the selected node
    Then the saved browser graph should not contain node "Ava"
    And I should return to the network overview

  Scenario: The self node is protected
    Given I open the English workspace with two unconnected people "Me" and "Ava"
    When I select graph node "Me" from the canvas
    Then the self node name should be editable
    When I rename the selected node to "Alix"
    Then the saved browser graph should contain node "Alix"
    And the self node should not have a delete action
