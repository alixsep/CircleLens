Feature: Main graph canvas

  Scenario: Selecting a person from the canvas opens the inspector
    Given I open the English workspace with a saved graph named "Mina"
    When I select graph node "Mina" from the canvas
    Then I should inspect node "Mina"

  Scenario: Searching for a person by name opens them in the inspector
    Given I open the English workspace with a saved graph named "Mina"
    When I search for "min" and choose "Mina"
    Then I should inspect node "Mina"

  Scenario: Searching for a person can put them in focus
    Given I open the English workspace with an analyzable network
    When I search for "soc" and focus on "Social"
    Then I should see a route to "Social" through "Broker"

  Scenario: User adds a person exactly where the canvas context menu was opened
    Given I start with a fresh browser graph
    When I open the English workspace
    And I add a person from the canvas context menu
    Then I should inspect node "New Node"

  Scenario: Double-clicking the canvas clears the current selection
    Given I open the English workspace with a saved graph named "Mina"
    When I select graph node "Mina" from the canvas
    And I clear the graph canvas selection
    Then I should return to the network overview

  Scenario: Selecting a relationship from the canvas opens the edge inspector
    Given I open the English workspace with a strength 3 connection between "Me" and "Ava"
    When I select the graph edge between "Me" and "Ava" from the canvas
    Then I should inspect a connection

  Scenario: The canvas target picker creates an undirected connection
    Given I open the English workspace with two unconnected people "Me" and "Ava"
    When I select graph node "Me" from the canvas
    And I start adding a connection from the selected node
    And I choose graph node "Ava" as the connection target on the canvas
    Then I should see the relationship added notification
    Then the saved browser graph should contain one connection between "Me" and "Ava"
    And I should see the connection "Ava" in the node inspector

  Scenario: A node context menu starts a new relationship
    Given I open the English workspace with two unconnected people "Me" and "Ava"
    When I open the context menu for graph node "Me"
    Then I should see only person-specific context actions
    And I start a relationship from context node "Me"
    And I choose graph node "Ava" as the connection target on the canvas
    Then I should see the relationship added notification
    And the saved browser graph should contain one connection between "Me" and "Ava"

  Scenario: User cancels target picking before creating a connection
    Given I open the English workspace with two unconnected people "Me" and "Ava"
    When I select graph node "Me" from the canvas
    And I start adding a connection from the selected node
    And I cancel adding a connection from the selected node
    Then the saved browser graph should contain no connection between "Me" and "Ava"

  Scenario: The canvas target picker does not duplicate a reversed-orientation stored connection
    Given I open the English workspace with a saved reversed-orientation connection between "Me" and "Ava"
    When I select graph node "Me" from the canvas
    And I start adding a connection from the selected node
    And I choose graph node "Ava" as the connection target on the canvas
    Then the saved browser graph should contain one connection between "Me" and "Ava"
