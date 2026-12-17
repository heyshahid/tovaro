# Platform OAuth & App Review Checklist

| Platform | Required Scopes | App Review Required? | Required Pages & Screencast |
| :--- | :--- | :--- | :--- |
| **YouTube (Google)** | `youtube.readonly` (Phase B), `youtube.upload` (Phase C) | Yes (for `youtube.upload` / public users; Testing mode allows up to 100 test users) | Privacy Policy, Terms, Authorized Redirect URI, OAuth Consent Screen + Screencast |
| **Facebook Pages & Instagram** | `pages_show_list`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish` | Yes (Meta App Review) | Privacy Policy, Terms, Data Deletion URL (`/data-deletion`), Screencast |
| **TikTok** | `user.info.basic`, `video.list`, `video.upload` | Yes (TikTok Developer Review) | Privacy Policy, Terms, Demo Video |
| **LinkedIn** | `openid`, `profile`, `w_member_social` | Yes (Share on LinkedIn / Community Management) | Privacy Policy, Terms, Verified Company Page |
| **X (Twitter)** | `tweet.read`, `tweet.write`, `users.read`, `offline.access` | No (Basic/Pro tier API key) | Privacy Policy, Terms, Callback URL |
| **Pinterest** | `boards:read`, `pins:read`, `pins:write` | Yes (Standard Access) | Privacy Policy, Terms |
| **WhatsApp Cloud API** | `whatsapp_business_messaging`, `whatsapp_business_management` | Yes (Meta Business Verification) | Privacy Policy, Terms |
| **Google Drive** | `drive.readonly` / `drive.file` | Yes (if restricted/sensitive scopes) | Privacy Policy, Terms |
| **Dropbox** | `files.metadata.read`, `files.content.read`, `files.content.write` | No (up to 500 users) | Privacy Policy, Terms |
