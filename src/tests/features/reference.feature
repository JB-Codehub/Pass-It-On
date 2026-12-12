Feature: Synthetic design references
  @AC-PWA-001
  Scenario: Discover the installable Pass It On app
    Given a guest opens the Pass It On welcome page
    Then Chromium can install the same Pass It On app from welcome and sign-in

  @AC-UX-08-02 @AC-UX-08-04
  Scenario: Use animated dropdowns with the keyboard and touch
    Given the marketplace reference is open for dropdown checks
    When I use the keyboard to inspect and change the price dropdown
    Then the price filter submits and touch users can select with reduced motion

  @AC-UX-01-01 @AC-UX-01-02 @AC-UX-01-03
  Scenario: Learn about Pass It On before signing in
    Given a guest opens the Pass It On welcome page
    When the guest follows the invitation instructions
    Then the guest can sign in and the marketplace still requires access

  @AC-UX-01-04
  Scenario: Explore the artwork on desktop and mobile
    Given a guest opens the Pass It On welcome page
    Then the welcome page fits supported widths and the artwork respects motion preferences

  @AC-UX-01-04
  Scenario: Load full-size chapter, offer, service, and sign-in photos
    Given a guest opens the Pass It On welcome page
    Then the refreshed photos decode for each selection and sign-in uses the courtyard artwork across layouts

  @AC-UX-07-02 @AC-UX-08-02 @AC-UX-09-02
  Scenario: Find a giveaway and read the listing
    Given the resident home reference is open
    When I explore the marketplace and filter to free items
    Then I can read the plant listing

  @AC-UX-23-04
  Scenario: Inspect the five mobile and desktop compositions
    Given the preview is running
    Then each reference fits the supported screen widths

  @AC-UX-10-02
  Scenario: Preview a draft without publishing it
    Given the listing form reference is open
    When I enter a giveaway and choose a synthetic photo
    Then I can preview the giveaway and return to editing
