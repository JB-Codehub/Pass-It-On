Feature: Residents share approved items in their community
  @AC-STAFF-SELL-01 @AC-STAFF-SELL-02 @AC-STAFF-SELL-04
  Scenario: A platform administrator publishes from the shared post dialog
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then I can post an item in the admin composer without resident membership

  @AC-GLOBAL-01 @AC-FRM-019-01 @AC-FRM-027-01 @AC-APT-001 @AC-FRM-030-01 @AC-TXN-001 @AC-FRM-032-01 @AC-LST-001 @AC-CAT-001 @AC-FRM-040 @AC-FRM-044 @AC-FRM-046 @AC-FRM-008 @AC-UX-12-01 @AC-UX-12-02 @AC-UX-12-03 @AC-UX-12-04
  Scenario: Moderate, publish and browse a listing with photos and video
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then the new community can issue a resident invitation
    Given two registered and approved residents of this community
    Then resident sign-in returns to the selected landing section
    When the seller recovers a partial autosave and selects future availability
    When the seller adds a category and can select it immediately
    And the seller drops listing photos and a video and submits for review
    Then the neighbour cannot see the listing before publication
    When staff reviews the gallery and publishes the listing
    And an edit of the published listing returns to review
    Then the neighbour can search and filter the approved listing
    And a resident from another community can view the opt-in listing in Global marketplace
    And the public landing page shows only the global listing preview
    And the neighbour can browse its photos and play its private video
    And the neighbour can save, reopen and remove a listing
    And a guest cannot access its media
    When the buyer messages the seller and proposes an inspection
    Then the seller can confirm the appointment and reservation
    And the confirmed appointment changes only when the seller accepts a new time
    And both participants confirm free collection and see the completed transaction
    When the seller changes their profile image
    Then their new avatar survives a reload
    And the seller can remove the photo and change their password
    When staff adds a cleared provider, a service offer and an announcement
    Then the neighbour sees the offer and announcement
    And the platform admin can grant scoped administration to the seller

  @AC-ADM-SCOPE-01 @AC-ADM-001 @AC-FRM-008-01 @AC-FRM-011-01 @AC-FRM-006-01
  Scenario: Invite a new community administrator from the admin workspace
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then the new community can issue a resident invitation
    When I save community settings and generate a scannable short invitation
    Then a new admin can activate their scoped account and sign in
    And that community admin can invite a second administrator to the same community
    And a Super Admin can invite and activate another Super Admin without a community

  @AC-FRM-029-01 @AC-FRM-033-01 @AC-UX-15-02 @AC-UX-16-02 @AC-UX-33-02 @AC-UX-33-03 @AC-TXN-002
  Scenario: Report a missed pickup and release a separate disputed reservation
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then the new community can issue a resident invitation
    Given two registered and approved residents of this community
    And the residents have confirmed pickups for two items
    When the seller reports the first pickup missed
    Then the buyer sees a missed pickup in Transactions
    When the buyer reports a handover problem for the second item
    Then staff can review the case and release the reservation without a sale
