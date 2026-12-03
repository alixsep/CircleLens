Feature: Focus mode

  Background:
    Given I open the English workspace with an analyzable network
    When I open the context menu for graph node "Social"
    And I focus on "Social" from the context menu

  Scenario: User sees the warmest route to someone they want to reach
    Then I should see a route to "Social" through "Broker"
    And the saved browser plan should focus on "Social"

  Scenario: The weekly plan leads with the next step toward the focus
    When I open the weekly plan
    Then I should see the move "Ask Broker to introduce you to Social"
    And the move "Ask Broker to introduce you to Social" should explain "Toward Social"

  Scenario: User reaches the person in focus
    When I open the weekly plan
    And I mark the move "Ask Broker to introduce you to Social" as "Warm response"
    And I open focus
    Then I should be told I am connected to "Social"

  Scenario: User ends focus
    When I exit focus
    Then the saved browser plan should have no focus
