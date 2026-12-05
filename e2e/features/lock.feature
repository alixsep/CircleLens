Feature: Passphrase lock

  Scenario: User locks the map and only the passphrase opens it again
    Given I open the English workspace with a saved graph named "Ava"
    When I lock the map with the passphrase "violet tram orbit"
    Then nothing readable about "Ava" should be left in browser storage
    When I reload the page
    Then I should see the lock screen
    When I unlock with "violet tram orbit!"
    Then I should be told the passphrase doesn't match
    When I unlock with "violet tram orbit"
    And I search for "Ava"
    Then the search should offer "Ava"

  Scenario: User who forgot the passphrase gets back in with the recovery key
    Given I open the English workspace with a saved graph named "Ava"
    When I lock the map with the passphrase "violet tram orbit"
    And I lock the map now
    And I recover the map with my recovery key and the new passphrase "amber field lantern"
    And I search for "Ava"
    Then the search should offer "Ava"
    When I lock the map now
    And I unlock with "amber field lantern"
    And I search for "Ava"
    Then the search should offer "Ava"

  Scenario: User who lost both the passphrase and the recovery key starts over
    Given I open the English workspace with a saved graph named "Ava"
    When I lock the map with the passphrase "violet tram orbit"
    And I lock the map now
    And I erase the map from the lock screen
    Then I should see the English workspace shell
    And nothing readable about "Ava" should be left in browser storage
