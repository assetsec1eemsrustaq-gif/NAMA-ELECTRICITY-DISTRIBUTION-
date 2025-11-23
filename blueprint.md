
# Project Blueprint

## Overview

This project is a Next.js application that allows users to fill out a mobile form, upload "before" and "after" images, and export the form data in various formats. The application is called "NAMA FIELDSIGHT" and is designed for the NAMA Electricity Distribution Company in Rustaq.

## Features

### Implemented Features:

*   **Mobile Form:** A dynamic form with cascading dropdowns for a streamlined user experience.
*   **Image Upload:** Users can upload "before" and "after" images from their devices.
*   **Work Record Management:**
    *   Users can save, edit, and delete individual work records.
    *   Users can save and delete all work records at once.
    *   A recovery option is available to restore deleted records.
*   **PDF Export:** Each work record can be downloaded as a PDF, and all records can be downloaded as a single PDF.
*   **Excel Export:** Work records can be downloaded as an Excel file.
*   **Styling:**
    *   All text in the application is displayed in uppercase and black for a consistent look and feel.
    *   The "Save All" and "Delete All" buttons are color-coded for intuitive use.
    *   The "Edit" and "Delete" buttons have a hover effect for better visual feedback.

### Current Plan

The current plan is to implement a recovery option for deleted records, improve the image containment in the form, and add a "Download All as PDF" button. I will also add a horizontal line to visually separate the form from the work records table.

### Steps for Current Implementation:

1.  **"Delete All" Recovery:**
    *   Add a state variable to temporarily store deleted records.
    *   Modify the "Delete All" function to move the records to the temporary storage.
    *   Add a "Recover" button that restores the records.
2.  **Image Containment:**
    *   Update the styling of the image containers to ensure that the images are properly contained.
3.  **"Download All as PDF":**
    *   Create a function to generate a multi-page PDF from all the work records.
    *   Add a "Download All as PDF" button.
4.  **Horizontal Line:**
    *   Add a horizontal line between the form and the work records table.
