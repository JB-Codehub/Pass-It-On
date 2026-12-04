# remaining-planned — Gherkin scenarios

```gherkin
@planned
Feature: Remaining MVP workflows (acceptance contracts, not executable in starter)
  @AC-APT-001
  Scenario: Inspection and pickup appointments
    Given an approved resident has an eligible conversation with a seller
    When the buyer proposes an inspection slot and the seller confirms
    Then the appointment is confirmed without reserving the listing
    And an overlapping confirmed slot is rejected across communities
  @AC-TXN-001
  Scenario: Reservation and mutual cash handover
    Given a buyer and seller agree to a paid item reservation
    When the buyer and seller independently confirm handover and matching cash amounts
    Then exactly one completed transaction is recorded
    And confirmed GMV includes the agreed amount once
  @AC-TXN-002
  Scenario: Competing buyers and dispute protection
    Given a listing has one accepted reservation
    When another buyer tries to reserve it or an expiry races a handover claim
    Then the second reservation fails and the unresolved claim prevents release
  @AC-SVC-002
  Scenario: Service enquiry
    Given an approved resident opens an active service
    When the resident sends an enquiry
    Then the authorized handler receives the enquiry without publishing private contacts
  @AC-AUTH-003
  Scenario: Passkey lifecycle with a virtual authenticator
    Given an authenticated account has enrolled a WebAuthn credential
    When the user signs in with a valid assertion and a fresh challenge
    Then a session is created and challenge replay is rejected

```

Scenario source exists; execution status: not run. See EXECUTION_STATUS.md. The `@planned` feature is intentionally excluded from execution until implementation and step definitions exist.
