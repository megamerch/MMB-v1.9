# File Manager - "Assign to Order" Feature

## New Feature Added

Users can now create orders directly from the Enhanced File Manager by selecting files and clicking **"Assign to Order"**.

## How It Works

### 1. Select Files in File Manager

**Location:** My Files page (`/files`)

- Check boxes on files you want to order
- Select as many files as needed
- Batch selection toolbar appears showing count

### 2. Click "Assign to Order"

- Green button with shopping cart icon appears in toolbar
- Click to open the assignment modal

### 3. Choose Your Option

**Option A: Create New Order**
- Big green button at top of modal
- Files are pre-selected in new order form
- Redirects to Order Form (`/orders/new`)
- Complete order details and checkout

**Option B: Add to Existing Draft Order**
- Modal shows list of your draft orders
- Click any draft order to add files
- Files are added automatically to that order
- Redirects to Order Form to continue editing
- Prevents duplicate files (won't add if already in order)

## User Benefits

✅ **Faster workflow** - No need to upload files multiple times
✅ **Organized approach** - Start orders from your organized file library
✅ **Flexibility** - Add to new or existing orders
✅ **Efficiency** - Batch select multiple files at once
✅ **Reusability** - Use the same files in multiple orders

## Technical Implementation

### New Components

**AssignToOrderModal.tsx**
- Modal dialog for order selection
- Lists user's draft orders
- "Create New Order" option
- Auto-adds files to selected order
- Navigation to Order Form

### Updated Components

**BatchOperationsToolbar.tsx**
- Added "Assign to Order" button
- Green button with shopping cart icon
- Only shows when files are selected
- Triggers the assignment modal

**EnhancedFileManager.tsx**
- Integrated AssignToOrderModal
- State management for modal visibility
- Passes selected files to modal
- Handles assignment completion

### Database Operations

**Checking Existing Items:**
```sql
SELECT file_id FROM order_items WHERE order_id = ?
```

**Adding Files to Order:**
```sql
INSERT INTO order_items (order_id, file_id, file_name, quantity, unit_price, total_price)
VALUES (?, ?, ?, 1, 0, 0)
```

**Loading Draft Orders:**
```sql
SELECT * FROM orders 
WHERE user_id = ? AND status = 'draft'
ORDER BY created_at DESC
LIMIT 10
```

## Usage Scenarios

### Scenario 1: Weekly Order Creation
1. User uploads files throughout the week
2. Organizes them with folders and tags
3. Friday: Selects all files for the week
4. Clicks "Assign to Order"
5. Creates new order with all files
6. Completes checkout in one go

### Scenario 2: Split Large Project
1. User creates initial order with some files
2. Saves as draft (doesn't checkout yet)
3. Later, needs to add more files
4. Goes to My Files
5. Selects additional files
6. Assigns to existing draft order
7. All files now in one order

### Scenario 3: Reordering Previous Designs
1. User wants to reorder files from 2 months ago
2. Goes to My Files
3. Uses filters to find old files
4. Selects files
5. Assigns to new order
6. No need to re-upload or search locally

## UI/UX Details

### Batch Toolbar Appearance
- Appears when files selected (green background)
- Shows file count
- "Assign to Order" button is prominent (green, left side)
- Other operations (Download, Favorite, Color, Delete) follow

### Modal Design
- Clean, modern interface
- Clear title: "Assign to Order"
- File count displayed
- Two-option layout:
  1. Create New Order (highlighted)
  2. Existing Draft Orders (list below)
- Loading states for async operations
- Error messages if issues occur

### Navigation Flow
```
My Files
  └─> Select Files
      └─> Assign to Order (click)
          └─> Modal Opens
              ├─> Create New Order → Order Form (new)
              └─> Select Draft → Order Form (existing)
```

## Error Handling

**No Draft Orders:**
- Shows friendly message
- Encourages creating new order
- Still allows "Create New Order" option

**Duplicate Files:**
- Checks existing order items
- Only adds new files
- Shows message if all files already in order

**Network Errors:**
- Displays error message
- Allows retry
- Doesn't close modal

## Code Location

**Files Created:**
- `/src/components/FileManager/AssignToOrderModal.tsx`

**Files Modified:**
- `/src/components/FileManager/BatchOperationsToolbar.tsx`
- `/src/components/FileManager/EnhancedFileManager.tsx`

## Testing Checklist

✅ Build completes successfully
✅ Modal opens when clicking "Assign to Order"
✅ "Create New Order" navigates to Order Form
✅ Files are pre-selected in new orders
✅ Draft orders load correctly
✅ Adding to existing orders works
✅ Duplicate files are prevented
✅ Error states display properly
✅ Modal closes correctly
✅ File selection clears after assignment

---

**Status:** ✅ Implemented and Built
**Version:** MMB v1.7+
**Build:** Successfully compiled
