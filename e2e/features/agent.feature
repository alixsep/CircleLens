Feature: AI agent connection

  Scenario: User allows an AI agent and copies the setup for their app
    Given I start with a fresh browser graph
    When I open the English workspace
    And I open the AI agent setup from the menu
    And I allow AI agents to connect
    Then the agent status should read "Waiting for your AI app"
    When I choose "Claude Code" in the agent setup
    Then the agent setup should show a command with "claude mcp add"
    When I reload the English workspace
    Then the top bar should show the agent status "Waiting for your AI app"
