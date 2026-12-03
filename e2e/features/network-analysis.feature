Feature: Network analysis lenses

  Background:
    Given I open the English workspace with an analyzable network
    When I open network analysis

  Scenario: User reviews the six lenses
    Then I should see the six analysis lenses
    And the analysis should say "Wealth fits what you want right now at 53%"

  Scenario: User follows a warm path and retargets it with the preference triangle
    When I open the "Warm path" lens
    Then the analysis should say "Reach Social (33% fit) through Broker"
    When I move the interest balance toward wealth
    Then the analysis should say "Reach Wealth"

  Scenario: User steps through the findings of a lens
    When I open the "Goal fit" lens
    And I go to the next finding
    Then the analysis should say "Island fits what you want right now at 33%"

  Scenario: User sees which relationship holds goodwill
    When I open the "Reciprocity gap" lens
    Then the analysis should say "Broker values you more than you value them"

  Scenario: User snaps the interest balance to twelfth proportions
    When I enable twelfth-proportion snapping
    Then the interest balance should use complete labels and twelfth proportions

  Scenario: User returns from analysis to the quick guide
    When I go back to the quick guide
    Then I should see the quick guide
