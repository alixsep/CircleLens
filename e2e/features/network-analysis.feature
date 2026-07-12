Feature: Explainable network analysis

  Background:
    Given I open the English workspace with an analyzable network
    When I open network analysis

  Scenario: User reviews six different recommendation lenses
    Then I should see six recommendation lenses
    And goal fit should recommend "Wealth"
    When I inspect the "Warm path" recommendation
    Then the warm path should connect "Broker" to "Wealth"

  Scenario: User changes the interest balance with the preference triangle
    When I move the interest balance toward social
    And I inspect the "Goal fit" recommendation
    Then goal fit should recommend "Social"

  Scenario: User snaps the interest balance to twelfth proportions
    When I enable twelfth-proportion snapping
    Then the interest balance should use complete labels and twelfth proportions

  Scenario: User returns from analysis to the quick guide
    When I go back from network analysis
    Then I should see the quick guide
