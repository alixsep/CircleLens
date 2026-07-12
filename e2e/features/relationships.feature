Feature: Bottom inspector relationships

  Scenario: Connections are undirected and sorted strongest first
    Given I open the English workspace with balanced relationships
    When I select graph node "Me" from the canvas
    Then I should inspect node "Me"
    And I should see connection cards ordered "Strong, Medium, Weak"
    And I should see 3 symbolic connection preview arrows

  Scenario: Selecting a connection opens the edge inspector and returns to the source node
    Given I open the English workspace with balanced relationships
    When I select graph node "Me" from the canvas
    And I open the inspector relationship "Strong"
    Then I should inspect a connection
    When I return from the connection inspector
    Then I should inspect node "Me"

  Scenario: User changes relationship strength from the edge inspector
    Given I open the English workspace with a strength 2 connection between "Me" and "Ava"
    When I select graph node "Me" from the canvas
    And I open the inspector relationship "Ava"
    And I set the selected connection strength to 5
    Then the saved browser graph should contain a strength 5 connection between "Me" and "Ava"
    And I should see the inner-circle connection description

  Scenario: User records leverage independently in both directions
    Given I open the English workspace with a strength 3 connection between "Me" and "Ava"
    When I select graph node "Me" from the canvas
    And I open the inspector relationship "Ava"
    And I set leverage from "Me" to "Ava" to -2
    And I set leverage from "Ava" to "Me" to 2
    Then the saved browser graph should contain leverage -2 from "Me" to "Ava"
    And the saved browser graph should contain leverage 2 from "Ava" to "Me"
    And I should see very negative sentiment from "Me" to "Ava"
    And I should see very positive sentiment from "Ava" to "Me"

  Scenario: User deletes a relationship without deleting either person
    Given I open the English workspace with a strength 3 connection between "Me" and "Ava"
    When I select graph node "Me" from the canvas
    And I open the inspector relationship "Ava"
    And I confirm deleting the selected connection
    Then the saved browser graph should contain no connection between "Me" and "Ava"
    And the saved browser graph should still contain nodes "Me" and "Ava"
    And I should return to the network overview
