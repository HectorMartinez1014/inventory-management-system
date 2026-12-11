# Inventory Management System

A web-based inventory management system developed to manage products, stock levels, purchase requests, and inventory operations across multiple store branches.

The application was designed to support the daily operations of a multi-branch retail business, centralizing inventory management and improving coordination between store branches and the warehouse.

## Features

- **Role-Based Access:** Different permissions for administrators, warehouse staff, and store employees.
- **Multi-Branch Inventory:** Manage inventory across multiple store locations.
- **Stock Management:** Track product quantities, available stock, and inventory movements.
- **Stock Requests:** Store employees can submit product requests to the warehouse.
- **Warehouse Fulfillment:** Warehouse staff can review, process, and fulfill store requests.
- **Real-Time Updates:** Keep inventory request information synchronized across users.
- **Product Management:** Manage products, suppliers, and product presentations.
- **Purchase Management:** Register and manage purchase-related operations.

## Technologies

- React
- TypeScript
- Vite
- Tailwind CSS
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase Realtime
- Git & GitHub
- Edge Functions

## Architecture Overview

The application uses React and TypeScript for the frontend, while Supabase provides backend services, including PostgreSQL database management, authentication, and real-time communication.

The system organizes users according to their roles and branch assignments, allowing each type of user to access the operations relevant to their responsibilities.

## Getting Started

### Prerequisites

- Node.js
- npm
- A Supabase project

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/HectorMartinez1014/inventory-management-system.git
   ```

2. Navigate to the project directory:

   ```bash
   cd inventory-management-system
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file in the project root using `.env.example` as a reference.

5. Add your Supabase project URL and anon key to the `.env` file.

6. Start the development server:

   ```bash
   npm run dev
   ```

## Environment Variables

The application requires the following environment variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Never expose private keys or service role credentials in frontend environment variables.

## Author

**Hector Alejandro Martinez Figueroa**

Computer Systems Engineering Graduate

[GitHub](https://github.com/HectorMartinez1014)