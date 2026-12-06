Feature: Open the administration portal
  @AC-FRM-002-01 @AC-COM-001
  Scenario: A development administrator creates a community
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then the new community can issue a resident invitation

  @AC-FRM-002-01
  Scenario: Reveal and hide the password from inside the login field
    Given I open the login page with a sample password
    When I use the inline password visibility control
    Then the password is hidden again and the login page stays open

  @AC-FRM-002-02
  Scenario: Login feedback preserves the page and distinguishes errors from warnings
    Given I open the login page with a sample password
    When sign-in is rejected and then rate limited
    Then the error and warning use the same space and preserve the form
