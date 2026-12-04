Feature: Invited resident registration
  @AC-FRM-001-01 @AC-UX-02-02 @AC-UX-05-02 @AC-UX-06-01
  Scenario: Join a community and wait for approval
    Given a fresh local resident invitation
    When I enter the synthetic resident details and register
    Then my pending membership survives a page reload
    And I cannot browse the private marketplace

  @AC-FRM-001-02 @AC-UX-05-04
  Scenario: Correct a password confirmation
    Given a fresh local resident invitation
    When I enter mismatched registration passwords
    Then the form explains the mismatch and keeps my name

  @AC-FRM-001-03 @AC-UX-02-03
  Scenario: Open an unavailable invitation
    When I open a nonexistent resident invitation
    Then registration is unavailable

  @AC-UX-02-04 @AC-UX-05-04
  Scenario: Read the registration form on mobile and desktop
    Given a fresh local resident invitation
    Then the empty registration form fits the supported screen widths
