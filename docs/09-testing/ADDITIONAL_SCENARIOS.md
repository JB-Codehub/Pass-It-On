# Additional acceptance coverage (planned; executable automation not supplied here)
```gherkin
@P0 @security
Feature: Authentication and scope
  Scenario: Registration validates password confirmation
    Given a valid resident invitation
    When registration uses nonmatching passwords
    Then no identity or membership is created and invitation capacity is unchanged
  Scenario: Session persists across reload
    Given a resident signed in with a password
    When the browser reloads within session validity
    Then the authorized account remains signed in
    When the resident signs out
    Then protected requests are denied
  Scenario: Passkey enrollment and replay
    Given an authenticated user has reauthenticated with their password
    When a virtual authenticator creates a credential and signs a fresh challenge
    Then sign-in succeeds with user verification
    And replay of the challenge fails
  Scenario: Revoke staff role while page is open
    Given a staff member has an active grant in community A
    When a Super Admin revokes that grant
    Then subsequent protected calls and media reads are denied
    And unrelated grants remain intact

@P0 @listing
Feature: Listing lifecycle and category regulation
  Scenario: Edit, resubmit, withdraw and archive item
    Given a resident owns a published listing with no active deal
    When the resident edits the item description and submits it for review
    Then the new revision awaits review and no stale badge is visible
    When the admin approves the new revision
    Then the item is visible in the correct community
    When the owner withdraws and archives the item
    Then the owner list shows the archived item and the feed excludes it
  Scenario: Pending category cannot publish
    Given a resident suggests an unapproved category and drafts an item
    When the item is submitted before the category is approved
    Then publishing is blocked until the category is active
  Scenario: Inspector fails a required check
    Given an independent verifier has a seller-consented assignment
    When a mandatory check is failed or not tested
    Then the admin cannot award the badge
  Scenario: Verify own product is forbidden
    Given the seller also has a product verifier role
    When the admin attempts to assign that seller as verifier
    Then the assignment is denied
  Scenario: Competing approval and edit
    Given an administrator is reviewing revision one
    When a newer revision exists
    Then approving revision one fails with a conflict
```
