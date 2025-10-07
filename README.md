
# E-Invoicing Backend

## Project Overview
E-Invoicing is a backend application used to add invoices, analyze them, calculate a score, and store the results. It provides APIs to manage invoices, generate reports, handle bulk uploads, and send emails.

---

## Tech Stack
- **Language & Framework:** Node.js, Express.js  
- **Database:** PostgreSQL (managed via Prisma ORM)  
- **Other Services:** Supabase, SendGrid  

---

## Installation & Setup

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd <repository-folder>
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:  
   Create a `.env` file in the root directory with the following content:

4. Run the database schema:
   ```bash
   npx prisma migrate dev --name init
   ```

5. Start the server:
   ```bash
   npm run dev
   ```

---

## API Endpoints

All endpoints require authentication unless stated otherwise.

| Route               | Description                              |
|--------------------|------------------------------------------|
| `/auth`             | Authentication (login/register)         |
| `/item`             | Manage items/invoices                    |
| `/report`           | Generate reports                         |
| `/bulk-upload`      | Upload multiple invoices at once         |
| `/analyze`          | Analyze invoice data                      |
| `/upload`           | Upload files                             |
| `/fields`           | Manage collection fields                 |
| `/email`            | Send emails                               |
| `/dashboard`        | Analytics dashboard                        |

### Example: Register a new user
```bash
curl --request POST   --url https://e-invoicing-task-be.onrender.com/auth/register   --header 'Content-Type: application/json'   --data '{
    "name": "hello",
    "email": "hello@gmail.com",
    "password": "123456"
}'
```

---

## Additional Info
- Use Postman or Insomnia to test APIs.  
- Authentication is required for most routes.  
- For adding a new user, use the `/auth/register` endpoint.
