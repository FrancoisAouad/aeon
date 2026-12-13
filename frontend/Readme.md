## Project aeon Frontend Documentation

This document outlines the necessary steps for setting up, running, and building the aeon frontend application.

---

### 🚀 Getting Started

#### Prerequisites

This project requires **Node Version Manager (NVM)** to manage the required Node.js version and a modern version of **Node.js (v24)**.

1.  **Download and Install NVM**
    Use the official `curl` command to install NVM:
    ```bash
    curl -o- [https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh](https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh) | bash
    ```

2.  **Install and Use Node.js Version 24**
    After installing NVM, use it to switch to the required version:
    ```bash
    nvm use 24
    ```
    *(If version 24 is not installed, NVM will prompt you to install it.)*

---

### 📦 Installation and Setup

Follow these steps sequentially to get all dependencies installed.

#### Installation Steps

* Run `npm ci` to install all project dependencies based on the `package-lock.json` file, ensuring a clean and consistent install.
    ```bash
    npm ci
    ```

---

### ▶️ Running the Project (Development)

This command starts the **Vite development server**.

#### Run Project

* Execute `npm run dev` to start the local server. The application will typically be available at **http://localhost:5173**.
    ```bash
    npm run dev
    ```

---

### 🏗️ Building for Production

To create an optimized, static version of the application ready for deployment, use the following commands.

#### Build for Production

1.  Ensure dependencies are up-to-date with `npm ci`.
    ```bash
    npm ci
    ```
2.  Run the build script. This will compile and optimize the assets into the `/dist` directory.
    ```bash
    npm run build
    ```
    *(Note: The command above assumes your project uses `npm run build` for production building, as running `npm run dev` typically starts the development server.)*

---

### 🔒 Demo Authentication Credentials

For initial testing and navigating protected routes:

| Field | Value |
| :--- | :--- |
| **Username** | `faouad` |
| **Password** | `00000000` |