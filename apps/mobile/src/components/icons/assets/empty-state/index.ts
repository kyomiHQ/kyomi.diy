// Generated from original scene geometry; edit authoring sources, then regenerate.
import my_feed_light from "./my-feed-light.png";
import my_feed_dark from "./my-feed-dark.png";
import all_feeds_light from "./all-feeds-light.png";
import all_feeds_dark from "./all-feeds-dark.png";
import unread_caught_up_light from "./unread-caught-up-light.png";
import unread_caught_up_dark from "./unread-caught-up-dark.png";
import saved_light from "./saved-light.png";
import saved_dark from "./saved-dark.png";
import read_later_light from "./read-later-light.png";
import read_later_dark from "./read-later-dark.png";
import recents_light from "./recents-light.png";
import recents_dark from "./recents-dark.png";
import sources_none_light from "./sources-none-light.png";
import sources_none_dark from "./sources-none-dark.png";
import folder_empty_light from "./folder-empty-light.png";
import folder_empty_dark from "./folder-empty-dark.png";
import folders_none_light from "./folders-none-light.png";
import folders_none_dark from "./folders-none-dark.png";
import search_prompt_light from "./search-prompt-light.png";
import search_prompt_dark from "./search-prompt-dark.png";
import search_no_results_light from "./search-no-results-light.png";
import search_no_results_dark from "./search-no-results-dark.png";
import import_opml_light from "./import-opml-light.png";
import import_opml_dark from "./import-opml-dark.png";
import settings_notifications_off_light from "./settings-notifications-off-light.png";
import settings_notifications_off_dark from "./settings-notifications-off-dark.png";
import settings_no_devices_light from "./settings-no-devices-light.png";
import settings_no_devices_dark from "./settings-no-devices-dark.png";
import settings_billing_no_invoices_light from "./settings-billing-no-invoices-light.png";
import settings_billing_no_invoices_dark from "./settings-billing-no-invoices-dark.png";
import settings_blocked_sources_light from "./settings-blocked-sources-light.png";
import settings_blocked_sources_dark from "./settings-blocked-sources-dark.png";
import settings_muted_keywords_light from "./settings-muted-keywords-light.png";
import settings_muted_keywords_dark from "./settings-muted-keywords-dark.png";
import settings_reader_no_highlights_light from "./settings-reader-no-highlights-light.png";
import settings_reader_no_highlights_dark from "./settings-reader-no-highlights-dark.png";
import settings_advanced_no_data_light from "./settings-advanced-no-data-light.png";
import settings_advanced_no_data_dark from "./settings-advanced-no-data-dark.png";
import settings_feedback_sent_light from "./settings-feedback-sent-light.png";
import settings_feedback_sent_dark from "./settings-feedback-sent-dark.png";
import offline_light from "./offline-light.png";
import offline_dark from "./offline-dark.png";
import load_error_light from "./load-error-light.png";
import load_error_dark from "./load-error-dark.png";
import permission_denied_light from "./permission-denied-light.png";
import permission_denied_dark from "./permission-denied-dark.png";
export const EMPTY_STATE_ASSETS = {
  "my-feed": { light: my_feed_light, dark: my_feed_dark },
  "all-feeds": { light: all_feeds_light, dark: all_feeds_dark },
  "unread-caught-up": { light: unread_caught_up_light, dark: unread_caught_up_dark },
  saved: { light: saved_light, dark: saved_dark },
  "read-later": { light: read_later_light, dark: read_later_dark },
  recents: { light: recents_light, dark: recents_dark },
  "sources-none": { light: sources_none_light, dark: sources_none_dark },
  "folder-empty": { light: folder_empty_light, dark: folder_empty_dark },
  "folders-none": { light: folders_none_light, dark: folders_none_dark },
  "search-prompt": { light: search_prompt_light, dark: search_prompt_dark },
  "search-no-results": { light: search_no_results_light, dark: search_no_results_dark },
  "import-opml": { light: import_opml_light, dark: import_opml_dark },
  "settings-notifications-off": {
    light: settings_notifications_off_light,
    dark: settings_notifications_off_dark,
  },
  "settings-no-devices": { light: settings_no_devices_light, dark: settings_no_devices_dark },
  "settings-billing-no-invoices": {
    light: settings_billing_no_invoices_light,
    dark: settings_billing_no_invoices_dark,
  },
  "settings-blocked-sources": {
    light: settings_blocked_sources_light,
    dark: settings_blocked_sources_dark,
  },
  "settings-muted-keywords": {
    light: settings_muted_keywords_light,
    dark: settings_muted_keywords_dark,
  },
  "settings-reader-no-highlights": {
    light: settings_reader_no_highlights_light,
    dark: settings_reader_no_highlights_dark,
  },
  "settings-advanced-no-data": {
    light: settings_advanced_no_data_light,
    dark: settings_advanced_no_data_dark,
  },
  "settings-feedback-sent": {
    light: settings_feedback_sent_light,
    dark: settings_feedback_sent_dark,
  },
  offline: { light: offline_light, dark: offline_dark },
  "load-error": { light: load_error_light, dark: load_error_dark },
  "permission-denied": { light: permission_denied_light, dark: permission_denied_dark },
} as const;
export type EmptyStateScene = keyof typeof EMPTY_STATE_ASSETS;
