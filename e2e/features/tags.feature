Feature: Tags and quick add

  Scenario: User adds the people they meet at a party and finds them by tag
    Given I open the English workspace with a saved graph named "Ava"
    When I open quick add
    And I add "Sina" with the contact "instagram.com/sina.beats" met through "Ava" and tagged "DJ"
    And I add "Reza" with the same context
    And I close quick add
    Then "Reza" should be saved tagged "DJ" and connected to "Ava"
    And "Sina" should be saved with the handle "instagram.com/sina.beats"
    When I highlight the tag "DJ"
    Then the tag "DJ" should be highlighted for 2 people
    When I search for "dj"
    Then the search should show "Reza" because of "DJ"

  Scenario: User finds the warmest way to anyone with a tag
    Given I start with a fresh browser graph
    When I open the English workspace
    And I open quick add
    And I quick add "Sina"
    And I quick add "Kian" whom I only heard of through "Sina", tagged "Organizer"
    And I close quick add
    And I open focus
    And I focus on everyone tagged "Organizer"
    Then I should see a route to "Organizer" through "Sina"
    And the route should lead to "Kian"

  Scenario: User moves the tag legend out of the way and it stays there
    Given I start with a fresh browser graph
    When I open the English workspace
    And I open quick add
    And I quick add "Sina"
    And I quick add "Kian" whom I only heard of through "Sina", tagged "Organizer"
    And I close quick add
    And I move the tag legend down
    And I reload the English workspace
    Then the tag legend should stay lower on the map

  Scenario: User is reminded the day after meeting someone until they log a contact
    Given I open the English workspace with "Sina" met yesterday
    When I open the weekly plan
    Then I should be asked to follow up with "Sina", met yesterday
    When I follow up with "Sina" as a warm response
    Then "Sina" should no longer need a follow-up
