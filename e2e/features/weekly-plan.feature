Feature: Weekly plan

  Rule: A network with one clear move

    Background:
      Given I open the English workspace with an analyzable network
      When I open the weekly plan

    Scenario: User sees this week's moves with the reason behind them
      Then this week should be on day 1
      And I should see the move "Ask Broker to introduce you to Wealth"
      And the move "Ask Broker to introduce you to Wealth" should explain "Via Broker"

    Scenario: User records how someone responded
      When I mark the move "Ask Broker to introduce you to Wealth" as "Warm response"
      Then the saved browser graph should connect "Me" and "Wealth"
      And the actions menu should show "1/1"

    Scenario: A move recorded in another tab shows up here
      When I mark the move "Ask Broker to introduce you to Wealth" as "Warm response" in another tab
      Then the actions menu should show "1/1"
      And the saved browser graph should connect "Me" and "Wealth"

    Scenario: User takes back a move recorded by mistake
      When I mark the move "Ask Broker to introduce you to Wealth" as "Warm response"
      And I undo the recorded move
      Then the move "Ask Broker to introduce you to Wealth" should be open again
      And the saved browser graph should not connect "Me" and "Wealth"

    Scenario: User keeps a move when nothing else could take its place
      When I skip the move "Ask Broker to introduce you to Wealth"
      Then I should see the move "Ask Broker to introduce you to Wealth"
      And I should be told nothing else fits this week

    Scenario: User chooses how many moves to plan per week
      When I choose 2 moves per week
      Then the saved browser plan should allow 2 moves per week

    Scenario: User returns from the weekly plan to the quick guide
      When I go back to the quick guide
      Then I should see the quick guide

  Rule: A network with more moves than the week holds

    Background:
      Given I open the English workspace with balanced relationships
      When I open the weekly plan
      And I choose 2 moves per week

    Scenario: User swaps a move that does not fit this week
      When I skip the move "Give Medium something first"
      Then I should not see the move "Give Medium something first"
      And I should see the move "Reconnect with Weak"
      And the saved browser plan should skip "Medium" this week
