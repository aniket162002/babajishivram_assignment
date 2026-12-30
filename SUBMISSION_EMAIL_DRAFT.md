# Submission Email Draft

**To:** Vidhi Gala `<vidhi.gala@babajishivram.com>`  
**Cc:** HR, Anjali  
**Subject:** Submission – Node Backend Developer Assignment (Event Management Portal)

---

Dear Vidhi,

Thank you for shortlisting my profile for the Node.js Backend Developer position.

I have completed the **Event Management Portal** assignment within the given timeline. Please find the submission details below:

- **Git Repository URL:** https://github.com/aniket162002/babajishivram_assignment
- **Submission Archive (Code + Database + Executable Launchers):** `Event_Management_Portal_Submission.zip` (attached)
- **Updated CV:** `<ATTACH_YOUR_UPDATED_CV.pdf>`
- **Expected Salary (CTC):** `<YOUR_EXPECTED_SALARY>`

### Summary of Implemented Features
1. **Authentication & Security**
   - Username/Password Login API (`POST /api/auth/login`) with JWT, `bcryptjs`, and **Login Rate Limiter**.
   - **Real-Time Single Login (Safari ↔ Chrome Scenario)**: Uses Socket.IO + DB-backed `activeSessionId` so logging in from a second browser immediately logs out the previous session in real time and displays a clear notification message.
2. **Events API & Timezone Handling**
   - Create Event API (`POST /api/events`) supporting title, description, nested category, multiple photo uploads (`multer`), and publish date/time converted to UTC.
   - Events remain hidden from the public events list until their publish time has passed.
   - Events List API (`GET /api/events`) formats all event timings accurately in the user's selected IANA timezone.
   - Delete Event API (`DELETE /api/events/:id`).
3. **Admin Console**
   - View all events with **creator/user details** and **media thumbnails**, plus filters for **Published**, **Not Published / Waiting Time**, **All Active**, and **Trash (Temp Deleted)**.
   - Confirmation dialog supporting **Temporary Delete (Soft Delete)**, **Restore**, and **Permanent Delete**.
   - Separate **Nested Categories** management page with collapsible tree view (add category inside any category, edit, and safe delete).
4. **Code Quality & Deliverables**
   - **ORM**: Prisma ORM with pre-seeded SQLite database (`backend/prisma/dev.db`) and SQL dump (`database/event_portal_dump.sql`).
   - **Validation**: Zod schema validation across all API inputs.
   - **ESLint**: Configured with 0 errors and 0 warnings across both backend and frontend.
   - **Executable & Docs**: Included `README.md`, `POSTMAN_COLLECTION.json`, `start.bat` (Windows one-click runner), and `start.sh` (Mac/Linux runner).

### Demo Credentials
- **Admin:** `admin` / `Admin@123`
- **User A:** `usera` / `User@123`
- **User B:** `userb` / `User@123`

Please let me know if you need any clarification or a live walkthrough. I look forward to hearing from you.

Warm regards,  
**<YOUR_FULL_NAME>**  
<YOUR_PHONE_NUMBER>  
<YOUR_EMAIL>
