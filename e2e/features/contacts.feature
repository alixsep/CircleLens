Feature: Contacts and search

  Scenario: User adds chosen contacts, and a repeat import adds nobody twice
    Given I start with a fresh browser graph
    When I open the English workspace
    And I import the contacts "Nora Quinn, Omar Saleh"
    And I add "Nora Quinn" from the contact import
    Then the saved browser graph should contain node "Nora Quinn"
    And the saved browser graph should not contain node "Omar Saleh"
    When I import the contacts "Nora Quinn, Omar Saleh"
    Then the contact import should offer only "Omar Saleh"

  Scenario: User finds someone by what they wrote about them
    Given I open the English workspace with a saved graph named "Ava"
    When I select graph node "Ava" from the canvas
    And I write the note "Met at the fintech meetup in Lyon"
    And I search for "fintech"
    Then the search should show "Ava" because of "fintech"
