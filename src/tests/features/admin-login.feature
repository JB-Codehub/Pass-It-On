Feature: Open the administration portal
  @AC-FRM-002-01 @AC-COM-001
  Scenario: A development administrator creates a community
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then the new community can issue a resident invitation
