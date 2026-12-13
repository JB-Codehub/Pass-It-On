Feature: Open the administration portal
  @AC-COM-EMPTY-01 @AC-COM-FORM-01 @AC-COM-QR-01
  Scenario: Handle an empty community directory and replace a revoked registration QR
    Given I sign in with the local development administrator account
    Then an empty community directory has a clear scope message
    When I create a community from the Community tab
    Then a duplicate or invalid community form stays open with feedback
    And I can reopen the same QR, revoke it and create a working replacement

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
