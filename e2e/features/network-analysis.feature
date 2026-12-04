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
