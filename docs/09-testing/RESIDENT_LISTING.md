# resident-listing — Gherkin scenarios

```gherkin
@P0 @listing
Feature: Resident listing and community moderation
  Background:
    Given I sign in as the seeded platform administrator
    When I create a unique community through the browser
    And I add an administrator-managed category
    And I invite and approve a new resident

  @AC-LST-001 @smoke
  Scenario: Resident posts an item and admin approves it
    When the resident creates an item draft with a photo
    Then the resident listing status is "DRAFT"
    When the resident submits the item for review
    Then the resident listing status is "PENDING_REVIEW"
    And the item is not visible in the resident marketplace
    When the administrator approves the item
    Then the item appears in the resident marketplace without an inspection badge

  @AC-CAT-001
  Scenario: User suggests a category and admin regulates it
    When the resident suggests a unique category
    Then the resident category suggestion is "PENDING"
    When the administrator approves the suggested category
    Then the resident category suggestion is "ACTIVE"

  @AC-VER-001
  Scenario: Independent verifier completes inspection and admin awards badge
    When I invite and activate a product verifier
    And the resident creates an item draft with a photo
    And the resident submits the item for review
    And the administrator assigns the item to the product verifier
    Then the item is not visible in the resident marketplace
    When the seller consents to the product inspection
    And the verifier completes all required inspection checks
    And the administrator approves the inspection
    Then the item appears in the resident marketplace with an inspection badge

```

Scenario source exists; execution status: not run. See EXECUTION_STATUS.md. The `@planned` feature is intentionally excluded from execution until implementation and step definitions exist.
