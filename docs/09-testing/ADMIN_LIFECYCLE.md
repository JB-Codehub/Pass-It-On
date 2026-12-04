# admin-lifecycle — Gherkin scenarios

```gherkin
@P0 @admin
Feature: Platform administrator manages community operations
  Background:
    Given I sign in as the seeded platform administrator

  @AC-COM-001 @smoke
  Scenario: Add, list, edit, suspend, reactivate and delete a community
    When I create a unique community through the browser
    Then the community is listed as "ACTIVE"
    When I edit the community name
    Then the updated community name is listed
    When I change community status to "SUSPENDED"
    Then the community is listed as "SUSPENDED"
    When I change community status to "ACTIVE"
    Then the community is listed as "ACTIVE"
    When I delete the community through the browser
    Then the community is listed as "ARCHIVED"

  @AC-ADM-001
  Scenario: Add, list, edit, suspend, activate and delete an administrator assignment
    When I create a unique community through the browser
    And I add a unique administrator for that community
    Then the administrator assignment is listed
    When I edit the administrator role to "PRODUCT_VERIFIER"
    Then the administrator role is "PRODUCT_VERIFIER"
    When I change administrator status to "SUSPENDED"
    Then the administrator status is "SUSPENDED"
    When I change administrator status to "ACTIVE"
    Then the administrator is not suspended or revoked
    When I delete the administrator assignment
    Then the administrator status is "REVOKED"

  @AC-SVC-001
  Scenario: Add, list, edit, activate, deactivate and delete a service
    When I create a unique community through the browser
    And I add an administrator-managed category
    And I create a service in that category
    Then the service is listed as "DRAFT"
    When I edit the service title
    Then the updated service title is listed
    When I change service status to "ACTIVE"
    Then the service is listed as "ACTIVE"
    When I change service status to "INACTIVE"
    Then the service is listed as "INACTIVE"
    When I delete the service
    Then the service is listed as "ARCHIVED"

```

Scenario source exists; execution status: not run. See EXECUTION_STATUS.md. The `@planned` feature is intentionally excluded from execution until implementation and step definitions exist.
