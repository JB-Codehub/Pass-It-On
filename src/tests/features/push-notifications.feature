Feature: Notification history and authorized links
  @PN-027 @PN-028 @PN-031 @PN-032 @PN-034 @PN-040 @PN-057 @PN-084 @PN-105
  Scenario: A resident manages and opens notifications across signed-in browser contexts
    Given I sign in with the local development administrator account
    When I create a community from the Community tab
    Then the new community can issue a resident invitation
    Given two registered and approved residents of this community
    When staff sends two real community notifications
    Then the buyer can manage the notification history and resume a trusted link after login
    And a new notification appears as a foreground toast
