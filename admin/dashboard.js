
/* =========================================
   BLESSING PHARMA - ADMIN DASHBOARD
========================================= */

/* SUPABASE CONNECTION */

const SUPABASE_URL = "https://pgsfcplwdruttyaggvvu.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_E2Fm2FHuHeLhD1IvEONP3g_I0Mno3BW";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);


/* =========================================
   ADMIN AUTHENTICATION
========================================= */

async function protectDashboard() {
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.replace("login.html");
        return false;
    }

    const { data: isAdmin, error: adminError } =
        await supabaseClient.rpc("is_blessing_admin");

    if (adminError || isAdmin !== true) {
        console.error("Admin verification failed:", adminError);
        await supabaseClient.auth.signOut();
        window.location.replace("login.html");
        return false;
    }

    return true;
}


/* =========================================
   DASHBOARD INITIALIZATION
========================================= */

async function initializeDashboard() {

    const $ = id => document.getElementById(id);

    /* MAIN ELEMENTS */

    const productTableBody = $("productTableBody");
    const emptyMessage = $("emptyMessage");

    const totalProducts = $("totalProducts");
    const availableProducts = $("availableProducts");
    const outOfStockProducts = $("outOfStockProducts");

    const productSearch = $("productSearch");
    const statusFilter = $("statusFilter");

    const addProductButton = $("addProductButton");
    const productFormContainer = $("productFormContainer");
    const productForm = $("productForm");

    const closeProductForm = $("closeProductForm");
    const cancelProductButton = $("cancelProductButton");

    const productName = $("productName");
    const productCategory = $("productCategory");
    const productDescription = $("productDescription");
    const productImage = $("productImage");

    const mainBranchStatus = $("mainBranchStatus");
    const comingSoonBranchStatus = $("comingSoonBranchStatus");

    const imagePreviewContainer = $("imagePreviewContainer");
    const imagePreview = $("imagePreview");

    const productFormMessage = $("productFormMessage");
    const saveProductButton = $("saveProductButton");

    const logoutButton = $("logoutButton");

    const menuToggle = $("menuToggle");
    const sidebar = $("sidebar");


let categories = [];
let editingCategoryId = null;

const categoryTableBody = $("categoryTableBody");
const categoryEmptyMessage = $("categoryEmptyMessage");

const categoryForm = $("categoryForm");
const categoryFormContainer = $("categoryFormContainer");
const categoryName = $("categoryName");
const categoryFormMessage = $("categoryFormMessage");

const addCategoryButton = $("addCategoryButton");
const cancelCategoryButton = $("cancelCategoryButton");
const saveCategoryButton = $("saveCategoryButton");



/* =========================================
   CATEGORY MANAGEMENT
========================================= */

async function loadCategories() {

    const { data, error } = await supabaseClient
        .from("categories")
        .select("*")
        .order("name", { ascending: true });

    if (error) throw error;

    categories = data || [];

    renderCategories();
    populateCategoryDropdown();
}


function renderCategories() {

    categoryTableBody.innerHTML = "";

    if (categories.length === 0) {
        categoryEmptyMessage.hidden = false;
        return;
    }

    categoryEmptyMessage.hidden = true;

    categories.forEach(category => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(category.name)}</td>

            <td>
                <span class="category-status">
                    ${category.is_active ? "Active" : "Inactive"}
                </span>
            </td>

            <td>
                <div class="category-actions">

                    <button type="button"
                        class="edit-category-btn"
                        data-id="${category.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>

                    <button type="button"
                        class="delete-category-btn"
                        data-id="${category.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>

                </div>
            </td>
        `;

        categoryTableBody.appendChild(row);
    });
}

/* =========================================
   MANAGEMENT PAGE NAVIGATION
========================================= */

const navigationLinks = document.querySelectorAll(
    ".sidebar-nav a[data-view]"
);

const managementSections = {
    products: document.getElementById("products"),
    categories: document.getElementById("categories"),
    "ai-products": document.getElementById("ai-products"),
    inventory: document.getElementById("inventory")
};

function showManagementSection(view) {

    // Hide all management sections
    Object.values(managementSections).forEach(section => {
        if (section) {
            section.hidden = true;
        }
    });

    // Display selected section
    if (managementSections[view]) {
        managementSections[view].hidden = false;
    }

    // Update active sidebar link
    navigationLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.view === view
        );
    });

    // Close mobile sidebar after selection
    sidebar.classList.remove("show");
}

navigationLinks.forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        const selectedView = link.dataset.view;

        showManagementSection(selectedView);

    });

});

// Default page
showManagementSection("products");


/* POPULATE PRODUCT CATEGORY DROPDOWN */

function populateCategoryDropdown() {

    const previousValue = productCategory.value;

    productCategory.innerHTML = `
        <option value="">Select Category</option>
    `;

    categories
        .filter(category => category.is_active)
        .forEach(category => {

            const option = document.createElement("option");

            option.value = category.name;
            option.textContent = category.name;

            productCategory.appendChild(option);
        });

    if (
        previousValue &&
        !Array.from(productCategory.options).some(
            option => option.value === previousValue
        )
    ) {
        const option = document.createElement("option");
        option.value = previousValue;
        option.textContent = previousValue;
        productCategory.appendChild(option);
    }

    productCategory.value = previousValue;
}


/* OPEN CATEGORY FORM */

function openCategoryForm(category = null) {

    editingCategoryId = category ? category.id : null;

    categoryForm.reset();

    categoryName.value = category ? category.name : "";

    $("categoryFormTitle").textContent = category
        ? "Edit Category"
        : "Add New Category";

    saveCategoryButton.innerHTML = category
        ? '<i class="fas fa-save"></i> Update Category'
        : '<i class="fas fa-save"></i> Save Category';

    categoryFormMessage.textContent = "";

    categoryFormContainer.hidden = false;

    categoryFormContainer.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* CLOSE CATEGORY FORM */

function closeCategoryForm() {

    categoryForm.reset();

    editingCategoryId = null;

    categoryFormContainer.hidden = true;

    categoryFormMessage.textContent = "";
}


/* SAVE CATEGORY */

categoryForm.addEventListener("submit", async event => {

    event.preventDefault();

    const name = categoryName.value.trim();

    if (!name) return;

    saveCategoryButton.disabled = true;
    saveCategoryButton.textContent = "Saving...";

    try {

        const duplicate = categories.find(category =>
            category.name.toLowerCase() === name.toLowerCase() &&
            category.id !== editingCategoryId
        );

        if (duplicate) {
            throw new Error("This category already exists.");
        }

        if (editingCategoryId) {

            const oldCategory = categories.find(category =>
                category.id === editingCategoryId
            );

            if (!oldCategory) {
                throw new Error("Category not found.");
            }

            // Update existing products using the old category name.
            if (oldCategory.name !== name) {

                const { error: productError } = await supabaseClient
                    .from("products")
                    .update({ category: name })
                    .eq("category", oldCategory.name);

                if (productError) throw productError;
            }

            const { error } = await supabaseClient
                .from("categories")
                .update({
                    name,
                    updated_at: new Date().toISOString()
                })
                .eq("id", editingCategoryId);

            if (error) throw error;

        } else {

            const { error } = await supabaseClient
                .from("categories")
                .insert({ name });

            if (error) throw error;
        }

        categoryFormMessage.style.color = "#08734C";
        categoryFormMessage.textContent = editingCategoryId
            ? "Category updated successfully!"
            : "Category added successfully!";

        await loadCategories();
        await loadProducts();

        setTimeout(closeCategoryForm, 800);

    } catch (error) {

        console.error("Category save error:", error);

        categoryFormMessage.style.color = "#dc3545";
        categoryFormMessage.textContent =
            error.message || "Unable to save category.";

    } finally {

        saveCategoryButton.disabled = false;

        saveCategoryButton.innerHTML = editingCategoryId
            ? '<i class="fas fa-save"></i> Update Category'
            : '<i class="fas fa-save"></i> Save Category';
    }
});


/* CATEGORY BUTTON EVENTS */

addCategoryButton.addEventListener("click", () => {
    openCategoryForm();
});

cancelCategoryButton.addEventListener("click", closeCategoryForm);


/* EDIT AND DELETE CATEGORY */

categoryTableBody.addEventListener("click", async event => {

    const editButton = event.target.closest(".edit-category-btn");
    const deleteButton = event.target.closest(".delete-category-btn");

    if (editButton) {

        const category = categories.find(item =>
            item.id === editButton.dataset.id
        );

        if (category) openCategoryForm(category);

        return;
    }

    if (deleteButton) {

        const category = categories.find(item =>
            item.id === deleteButton.dataset.id
        );

        if (!category) return;

        const hasProducts = products.some(product =>
            product.category === category.name
        );

        if (hasProducts) {
            alert(
                "This category cannot be deleted because products are assigned to it. Reassign those products first."
            );
            return;
        }

        if (!confirm(
            `Are you sure you want to delete "${category.name}"?`
        )) return;

        deleteButton.disabled = true;

        try {

            const { error } = await supabaseClient
                .from("categories")
                .delete()
                .eq("id", category.id);

            if (error) throw error;

            await loadCategories();

            alert("Category deleted successfully.");

        } catch (error) {

            console.error("Category deletion error:", error);

            alert(
                error.message || "Unable to delete category."
            );

            deleteButton.disabled = false;
        }
    }
});



    /* DATA */

    let products = [];
let branches = [];
let branchAvailability = [];
let selectedImage = null;

let editingProductId = null;
let existingImageUrl = null;


/* =========================================
   BLESSING PHARMA AI DATABASE
========================================= */

let aiProducts = [];
let aiInventory = [];

const aiProductTableBody = $("aiProductTableBody");
const aiProductSearch = $("aiProductSearch");
const aiCategoryFilter = $("aiCategoryFilter");

const inventoryTableBody = $("inventoryTableBody");
const inventorySearch = $("inventorySearch");
const inventoryStatusFilter = $("inventoryStatusFilter");
const inventoryBranchFilter = $("inventoryBranchFilter");

/*
 * Supabase commonly limits a response to 1,000 rows.
 * Fetch in batches so all 2,093 products can load.
 */
async function loadAllRows(tableName, selectFields, orderColumn) {

    const batchSize = 500;
    let allRows = [];
    let start = 0;

    while (true) {

        const { data, error } = await supabaseClient
            .from(tableName)
            .select(selectFields)
            .order(orderColumn, { ascending: true })
            .range(start, start + batchSize - 1);

        if (error) throw error;

        allRows = allRows.concat(data || []);

        if (!data || data.length < batchSize) {
            break;
        }

        start += batchSize;
    }

    return allRows;
}



/* LOAD AI PRODUCTS */

async function loadAIProducts() {

    aiProductTableBody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align:center;">
                Loading AI products...
            </td>
        </tr>
    `;

    // Load existing AI products
    aiProducts = await loadAllRows(
        "ai_products",
        "id, item_code, product_name, retail_price, category, brand, specifications, is_active",
        "item_code"
    );

    // Load ALL Standard Cost records in batches
let costRecords = [];

try {

    costRecords = await loadAllRows(
        "ai_product_costs",
        "item_code, standard_cost",
        "item_code"
    );

} catch (error) {

    console.error("Error loading Standard Costs:", error);

    alert("Unable to load Standard Costs. Please check your admin access.");

    return;
}

    // Match Standard Cost using item_code
    const costMap = new Map(
        (costRecords || []).map(record => [
            String(record.item_code).trim().toUpperCase(),
            record.standard_cost
        ])
    );

    // Attach Standard Cost to each AI product
    aiProducts = aiProducts.map(product => ({
        ...product,
        standard_cost:
            costMap.get(String(product.item_code).trim().toUpperCase()) ?? null
    }));

    console.log(
    "MID THIGH PRODUCT:",
    aiProducts.find(p => p.item_code === "010029026680")
);

    renderAIProducts();
    updateAISummary();
    populateAICategoryFilter();
}



/* AI PRODUCT SUMMARY */

function updateAISummary() {

    $("aiTotalProducts").textContent = aiProducts.length;

    $("aiPricedProducts").textContent =
        aiProducts.filter(product =>
            product.retail_price !== null &&
            product.retail_price !== undefined
        ).length;

    $("aiUncategorizedProducts").textContent =
        aiProducts.filter(product =>
            !product.category || !product.category.trim()
        ).length;
}


/* AI CATEGORY FILTER */

function populateAICategoryFilter() {

    const previousValue = aiCategoryFilter.value;

    const categories = [
        ...new Set(
            aiProducts
                .map(product => (product.category || "").trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    aiCategoryFilter.innerHTML =
        '<option value="all">All Categories</option>';

    categories.forEach(category => {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        aiCategoryFilter.appendChild(option);
    });

    aiCategoryFilter.value =
        categories.includes(previousValue) ? previousValue : "all";
}



/* DISPLAY AI PRODUCTS */

function renderAIProducts() {

    if (!aiProductTableBody) return;

    const search = aiProductSearch.value.trim().toLowerCase();
    const selectedCategory = aiCategoryFilter.value;

    const filtered = aiProducts.filter(product => {

        const matchesSearch =
            (product.item_code || "").toLowerCase().includes(search) ||
            (product.product_name || "").toLowerCase().includes(search) ||
            (product.brand || "").toLowerCase().includes(search);

        const matchesCategory =
            selectedCategory === "all" ||
            product.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    aiProductTableBody.innerHTML = "";

    $("aiProductEmptyMessage").hidden = filtered.length > 0;

    filtered.forEach(product => {

        const row = document.createElement("tr");

        const formatPrice = value => {
            if (value === null || value === undefined || value === "") {
                return "—";
            }

            return "₱" + Number(value).toLocaleString(
                "en-PH",
                {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }
            );
        };

        const price = formatPrice(product.retail_price);
        const standardCost = formatPrice(product.standard_cost);

        row.innerHTML = `
            <td>${escapeHTML(product.item_code)}</td>

            <td class="product-name">
                ${escapeHTML(product.product_name)}
            </td>

            <td>${price}</td>

            <td class="standard-cost-value">
                ${standardCost}
            </td>

            <td>
                ${escapeHTML(product.category || "Uncategorized")}
            </td>

            <td>${escapeHTML(product.brand || "—")}</td>

            <td>
                <button
                    type="button"
                    class="ai-action-btn"
                    data-ai-edit="${escapeHTML(product.id)}">
                    <i class="fas fa-edit"></i> Edit
                </button>
            </td>
        `;

        aiProductTableBody.appendChild(row);
    });
}


/* AI PRODUCT MODAL */

let editingAIProduct = null;

function editAIProduct(product = null) {

    editingAIProduct = product;

    document.getElementById("aiProductModalTitle").textContent =
        product ? "Edit AI Product" : "Add AI Product";

    document.getElementById("saveAIProductButton").textContent =
        product ? "Save Changes" : "Add Product";

    document.getElementById("editAIItemCode").value =
        product?.item_code || "";

    document.getElementById("editAIProductName").value =
        product?.product_name || "";

    document.getElementById("editAIRetailPrice").value =
        product?.retail_price ?? "";

    document.getElementById("editAIStandardCost").value =
        product?.standard_cost ?? "";

    document.getElementById("editAICategory").value =
        product?.category || "";

    document.getElementById("editAIBrand").value =
        product?.brand || "";

    document.getElementById("editAISpecifications").value =
        product?.specifications || "";

    document.getElementById("aiProductModal").hidden = false;
}

function closeAIProductModal() {
    document.getElementById("aiProductModal").hidden = true;
    document.getElementById("aiProductForm").reset();
    editingAIProduct = null;
}


/* SAVE AI PRODUCT FROM MODAL */

async function saveAIProductFromModal(event) {

    event.preventDefault();

    const itemCode = document.getElementById("editAIItemCode").value.trim();
    const name = document.getElementById("editAIProductName").value.trim();

    const priceInput = document.getElementById("editAIRetailPrice").value.trim();
    const costInput = document.getElementById("editAIStandardCost").value.trim();

    const category = document.getElementById("editAICategory").value.trim();
    const brand = document.getElementById("editAIBrand").value.trim();
    const specifications = document.getElementById("editAISpecifications").value.trim();

    const product = editingAIProduct;
    const originalCode = product ? product.item_code : null;

    if (!itemCode || !name) {
        alert("Item Code and Product Name are required.");
        return;
    }

    let retailPrice = null;

    if (priceInput !== "") {
        retailPrice = Number(priceInput);

        if (!Number.isFinite(retailPrice) || retailPrice < 0) {
            alert("Please enter a valid non-negative Retail Price.");
            return;
        }
    }

    let standardCost = null;

    if (costInput !== "") {
        standardCost = Number(costInput);

        if (!Number.isFinite(standardCost) || standardCost < 0) {
            alert("Please enter a valid non-negative Standard Cost.");
            return;
        }
    }

    const duplicate = aiProducts.find(item =>
        String(item.item_code).trim().toLowerCase() === itemCode.toLowerCase() &&
        item.id !== (product ? product.id : null)
    );

    if (duplicate) {
        alert("That Item Code already exists.");
        return;
    }

    const productData = {
        item_code: itemCode,
        product_name: name,
        retail_price: retailPrice,
        category: category || null,
        brand: brand || null,
        specifications: specifications || null,
        updated_at: new Date().toISOString()
    };

    const saveButton = document.getElementById("saveAIProductButton");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {

        // Find the existing Standard Cost record when editing
        let existingCost = null;

        if (product) {

            const { data, error } = await supabaseClient
                .from("ai_product_costs")
                .select("item_code, standard_cost")
                .eq("item_code", originalCode)
                .maybeSingle();

            if (error) throw error;

            existingCost = data;
        }

        // Check whether the new Item Code already has a cost record
        if (!product || itemCode !== originalCode) {

            const { data, error } = await supabaseClient
                .from("ai_product_costs")
                .select("item_code")
                .eq("item_code", itemCode)
                .maybeSingle();

            if (error) throw error;

            if (data) {
                alert(
                    "This Item Code already has a Standard Cost record. " +
                    "Please resolve the existing record before using this code."
                );
                return;
            }
        }

        // Save AI product
        if (product) {

            const { error } = await supabaseClient
                .from("ai_products")
                .update(productData)
                .eq("id", product.id);

            if (error) throw error;

        } else {

            const { error } = await supabaseClient
                .from("ai_products")
                .insert({
                    ...productData,
                    is_active: true
                });

            if (error) throw error;
        }

        // Save Standard Cost separately
        if (existingCost) {

            const costUpdate = {
                item_code: itemCode,
                product_name: name,
                updated_at: new Date().toISOString()
            };

            // Blank Standard Cost means preserve existing value
            if (standardCost !== null) {
                costUpdate.standard_cost = standardCost;
            }

            const { error } = await supabaseClient
                .from("ai_product_costs")
                .update(costUpdate)
                .eq("item_code", originalCode);

            if (error) throw error;

        } else if (standardCost !== null) {

            const { error } = await supabaseClient
                .from("ai_product_costs")
                .insert({
                    item_code: itemCode,
                    product_name: name,
                    standard_cost: standardCost
                });

            if (error) throw error;
        }

        alert(
            product
                ? "AI product and Standard Cost saved successfully."
                : "AI product and Standard Cost added successfully."
        );

        closeAIProductModal();

        await loadAIProducts();
        await loadInventory();

    } catch (error) {

        console.error("AI product save error:", error);

        alert(error.message || "Unable to save AI product.");

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = editingAIProduct
            ? "Save Changes"
            : "Add Product";
    }
}


/* MODAL EVENTS */

document.getElementById("aiProductForm").addEventListener(
    "submit",
    saveAIProductFromModal
);

document.getElementById("closeAIProductModal").addEventListener(
    "click",
    closeAIProductModal
);

document.getElementById("cancelAIProductModal").addEventListener(
    "click",
    closeAIProductModal
);

document.getElementById("aiProductModal").addEventListener(
    "click",
    function(event) {
        if (event.target === this) {
            closeAIProductModal();
        }
    }
);

document.addEventListener("keydown", function(event) {
    if (
        event.key === "Escape" &&
        !document.getElementById("aiProductModal").hidden
    ) {
        closeAIProductModal();
    }
});



/* AI PRODUCT BUTTONS */

$("addAIProductButton").addEventListener("click", () => {
    editAIProduct(product);
});

aiProductTableBody.addEventListener("click", event => {

    const button = event.target.closest("[data-ai-edit]");

    if (!button) return;

    const product = aiProducts.find(item =>
        item.id === button.dataset.aiEdit
    );

    if (product) editAIProduct(product);
});

aiProductSearch.addEventListener("input", renderAIProducts);
aiCategoryFilter.addEventListener("change", renderAIProducts);


/* =========================================
   AI INVENTORY MANAGEMENT
========================================= */

/* LOAD BRANCH INVENTORY */

async function loadInventory() {

    const branchCode = inventoryBranchFilter.value || "main";
    const branch = getBranch(branchCode);

    if (!branch) {
        throw new Error("Selected inventory branch was not found.");
    }

    inventoryTableBody.innerHTML = `
        <tr>
            <td colspan="7" style="text-align:center;">
                Loading inventory...
            </td>
        </tr>
    `;

    const allInventory = await loadAllRows(
        "ai_product_inventory",
        "id, product_id, branch_id, stock_quantity, low_stock_threshold, last_counted_at, updated_at",
        "product_id"
    );

    aiInventory = allInventory.filter(item =>
        item.branch_id === branch.id
    );

    renderInventory();
    updateInventorySummary();
}


/* DETERMINE STOCK STATUS */

function getInventoryStatus(item) {

    if (item.stock_quantity === null ||
        item.stock_quantity === undefined) {
        return "uncounted";
    }

    if (Number(item.stock_quantity) === 0) {
        return "out_of_stock";
    }

    if (Number(item.stock_quantity) <= Number(item.low_stock_threshold ?? 5)) {
        return "low_stock";
    }

    return "in_stock";
}


/* INVENTORY SUMMARY */

function updateInventorySummary() {

    const total = aiInventory.length;

    const uncounted = aiInventory.filter(item =>
        getInventoryStatus(item) === "uncounted"
    ).length;

    const lowOrOut = aiInventory.filter(item => {
        const status = getInventoryStatus(item);
        return status === "low_stock" || status === "out_of_stock";
    }).length;

    $("inventoryTotalProducts").textContent = total;
    $("inventoryUncountedProducts").textContent = uncounted;
    $("inventoryLowStockProducts").textContent = lowOrOut;
}


/* DISPLAY INVENTORY */

function renderInventory() {

    if (!inventoryTableBody) return;

    const search = inventorySearch.value.trim().toLowerCase();
    const filter = inventoryStatusFilter.value;

    const productMap = new Map(
        aiProducts.map(product => [product.id, product])
    );

    const filtered = aiInventory.filter(item => {

        const product = productMap.get(item.product_id);

        if (!product) return false;

        const matchesSearch =
            (product.item_code || "").toLowerCase().includes(search) ||
            (product.product_name || "").toLowerCase().includes(search);

        const status = getInventoryStatus(item);

        const matchesStatus =
            filter === "all" || filter === status;

        return matchesSearch && matchesStatus;
    });

    inventoryTableBody.innerHTML = "";

    $("inventoryEmptyMessage").hidden = filtered.length > 0;

    filtered.forEach(item => {

        const product = productMap.get(item.product_id);
        const status = getInventoryStatus(item);

        const statusLabels = {
            uncounted: "Uncounted",
            in_stock: "In Stock",
            low_stock: "Low Stock",
            out_of_stock: "Out of Stock"
        };

        const statusClasses = {
            uncounted: "uncounted",
            in_stock: "in-stock",
            low_stock: "low-stock",
            out_of_stock: "out-of-stock"
        };

        const price = product.retail_price === null
            ? "—"
            : "₱" + Number(product.retail_price).toFixed(2);

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(product.item_code)}</td>
            <td class="product-name">${escapeHTML(product.product_name)}</td>
            <td>${price}</td>

            <td>
                <input
                    type="number"
                    min="0"
                    step="1"
                    class="inventory-quantity-input"
                    data-stock-id="${item.id}"
                    value="${item.stock_quantity ?? ""}"
                    placeholder="Uncounted"
                    aria-label="Stock quantity">
            </td>

            <td>
                <input
                    type="number"
                    min="0"
                    step="1"
                    class="inventory-threshold-input"
                    data-threshold-id="${item.id}"
                    value="${item.low_stock_threshold ?? 5}"
                    aria-label="Low stock threshold">
            </td>

            <td>
                <span class="stock-status ${statusClasses[status]}">
                    ${statusLabels[status]}
                </span>
            </td>

            <td>
                <button
                    type="button"
                    class="inventory-save-btn"
                    data-inventory-save="${item.id}">
                    <i class="fas fa-save"></i> Save
                </button>
            </td>
        `;

        inventoryTableBody.appendChild(row);
    });
}


/* SAVE INVENTORY QUANTITY AND THRESHOLD */

inventoryTableBody.addEventListener("click", async event => {

    const button = event.target.closest("[data-inventory-save]");

    if (!button) return;

    const inventoryId = button.dataset.inventorySave;

    const quantityInput = inventoryTableBody.querySelector(
        `[data-stock-id="${inventoryId}"]`
    );

    const thresholdInput = inventoryTableBody.querySelector(
        `[data-threshold-id="${inventoryId}"]`
    );

    const quantityText = quantityInput.value.trim();
    const thresholdText = thresholdInput.value.trim();

    const quantity = quantityText === ""
        ? null
        : Number(quantityText);

    const threshold = thresholdText === ""
        ? 5
        : Number(thresholdText);

    if (
        (quantity !== null &&
            (!Number.isInteger(quantity) || quantity < 0)) ||
        !Number.isInteger(threshold) ||
        threshold < 0
    ) {
        alert("Enter valid non-negative whole numbers.");
        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {

        const updateData = {
            stock_quantity: quantity,
            low_stock_threshold: threshold,
            last_counted_at: quantity === null
                ? null
                : new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const { error } = await supabaseClient
            .from("ai_product_inventory")
            .update(updateData)
            .eq("id", inventoryId);

        if (error) throw error;

        const index = aiInventory.findIndex(item =>
            item.id === inventoryId
        );

        if (index !== -1) {
            aiInventory[index] = {
                ...aiInventory[index],
                ...updateData
            };
        }

        renderInventory();
        updateInventorySummary();

    } catch (error) {

        console.error("Inventory update error:", error);

        alert(
            error.message || "Unable to update inventory."
        );

        button.disabled = false;
        button.innerHTML = '<i class="fas fa-save"></i> Save';
    }
});


/* INVENTORY SEARCH AND FILTER */

inventorySearch.addEventListener("input", renderInventory);

inventoryStatusFilter.addEventListener("change", renderInventory);

inventoryBranchFilter.addEventListener("change", async () => {

    try {
        await loadInventory();
    } catch (error) {
        console.error("Inventory loading error:", error);
        alert(error.message || "Unable to load inventory.");
    }
});



    /* =========================================
       HELPER FUNCTIONS
    ========================================= */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }


    function showFormMessage(message, type = "error") {
        productFormMessage.textContent = message;
        productFormMessage.style.color =
            type === "success" ? "#08734C" : "#dc3545";
    }


    function getBranch(branchCode) {
        return branches.find(branch =>
            branch.branch_code === branchCode
        );
    }


    function getProductBranchStatus(productId, branchCode) {

        const branch = getBranch(branchCode);

        if (!branch) return "coming_soon";

        const record = branchAvailability.find(item =>
            item.product_id === productId &&
            item.branch_id === branch.id
        );

        return record
            ? record.availability_status
            : "coming_soon";
    }


    function getStatusLabel(status) {
        const labels = {
            available: "Available",
            out_of_stock: "Out of Stock",
            coming_soon: "Coming Soon"
        };

        return labels[status] || "Coming Soon";
    }


    function getStatusClass(status) {
        const classes = {
            available: "available",
            out_of_stock: "out",
            coming_soon: "low"
        };

        return classes[status] || "low";
    }


    /* =========================================
       LOAD BRANCHES
    ========================================= */

    async function loadBranches() {

        const { data, error } = await supabaseClient
            .from("branches")
            .select("id, branch_name, branch_code")
            .eq("is_active", true);

        if (error) throw error;

        branches = data || [];

        if (!getBranch("main") || !getBranch("coming-soon")) {
            throw new Error(
                "Main Branch or Coming Soon branch is missing or inactive."
            );
        }
    }


    /* =========================================
       LOAD PRODUCTS AND AVAILABILITY
    ========================================= */

    async function loadProducts() {

        productTableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;">
                    Loading products...
                </td>
            </tr>
        `;

        try {

            const [
                productsResult,
                availabilityResult
            ] = await Promise.all([

                supabaseClient
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("product_name", { ascending: true }),

                supabaseClient
                    .from("branch_product_availability")
                    .select(`
                        id,
                        product_id,
                        branch_id,
                        stock_quantity,
                        low_stock_threshold,
                        availability_status
                    `)

            ]);

            if (productsResult.error) throw productsResult.error;
            if (availabilityResult.error) throw availabilityResult.error;

            products = productsResult.data || [];
            branchAvailability = availabilityResult.data || [];

            renderProducts();
            updateDashboardSummary();

        } catch (error) {

            console.error("Product loading error:", error);

            productTableBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align:center;">
                        Unable to load products.
                    </td>
                </tr>
            `;
        }
    }


    /* =========================================
       DISPLAY PRODUCTS
    ========================================= */

    function renderProducts() {

        const searchValue = productSearch.value
            .trim()
            .toLowerCase();

        const filterValue = statusFilter.value;

        const filteredProducts = products.filter(product => {

            const name = (product.product_name || "").toLowerCase();
            const category = (product.category || "").toLowerCase();

            const matchesSearch =
                name.includes(searchValue) ||
                category.includes(searchValue);

            const mainStatus = getProductBranchStatus(
                product.id,
                "main"
            );

            const comingSoonStatus = getProductBranchStatus(
                product.id,
                "coming-soon"
            );

            const matchesFilter =
                filterValue === "all" ||
                (
                    filterValue === "available" &&
                    (
                        mainStatus === "available" ||
                        comingSoonStatus === "available"
                    )
                ) ||
                (
                    filterValue === "out" &&
                    mainStatus === "out_of_stock" &&
                    comingSoonStatus === "out_of_stock"
                );

            return matchesSearch && matchesFilter;
        });


        productTableBody.innerHTML = "";

        if (filteredProducts.length === 0) {
            emptyMessage.style.display = "block";
            return;
        }

        emptyMessage.style.display = "none";


        filteredProducts.forEach(product => {

            const mainStatus = getProductBranchStatus(
                product.id,
                "main"
            );

            const comingSoonStatus = getProductBranchStatus(
                product.id,
                "coming-soon"
            );

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="product-info">
                        <span>
                            ${escapeHTML(product.product_name)}
                        </span>
                    </div>
                </td>

                <td>${escapeHTML(product.category)}</td>

                <td>
                    <select
                        class="branch-status-select"
                        data-product-id="${product.id}"
                        data-branch-code="main"
                        aria-label="Main Branch availability for ${escapeHTML(product.product_name)}">

                        <option value="available"
                            ${mainStatus === "available" ? "selected" : ""}>
                            Available
                        </option>

                        <option value="out_of_stock"
                            ${mainStatus === "out_of_stock" ? "selected" : ""}>
                            Out of Stock
                        </option>
                    </select>
                </td>

                <td>
                    <select
                        class="branch-status-select"
                        data-product-id="${product.id}"
                        data-branch-code="coming-soon"
                        aria-label="Coming Soon branch availability for ${escapeHTML(product.product_name)}">

                        <option value="available"
                            ${comingSoonStatus === "available" ? "selected" : ""}>
                            Available
                        </option>

                        <option value="out_of_stock"
                            ${comingSoonStatus === "out_of_stock" ? "selected" : ""}>
                            Out of Stock
                        </option>

                        <option value="coming_soon"
                            ${comingSoonStatus === "coming_soon" ? "selected" : ""}>
                            Coming Soon
                        </option>
                    </select>
                </td>

                <td>
    <div class="product-actions">
        <button
            type="button"
            class="edit-product-btn"
            data-product-id="${product.id}"
            title="Edit Product">
            <i class="fas fa-edit"></i> Edit
        </button>

        <button
            type="button"
            class="delete-product-btn"
            data-product-id="${product.id}"
            title="Delete Product">
            <i class="fas fa-trash"></i> Delete
        </button>
    </div>
</td>
            `;

            productTableBody.appendChild(row);
        });
    }

    /* =========================================
   EDIT PRODUCT
========================================= */

productTableBody.addEventListener("click", async event => {

    const editButton = event.target.closest(".edit-product-btn");
    const deleteButton = event.target.closest(".delete-product-btn");

    // EDIT PRODUCT
    if (editButton) {

        const productId = editButton.dataset.productId;

        const product = products.find(item =>
            item.id === productId
        );

        if (!product) {
            alert("Product not found.");
            return;
        }

        editingProductId = product.id;
        existingImageUrl = product.image_url || null;
        selectedImage = null;

        productForm.reset();

        productName.value = product.product_name || "";

const existingCategory = product.category || "";

if (
    existingCategory &&
    !Array.from(productCategory.options).some(
        option => option.value === existingCategory
    )
) {
    const option = document.createElement("option");
    option.value = existingCategory;
    option.textContent = existingCategory;
    productCategory.appendChild(option);
}

productCategory.value = existingCategory;
productDescription.value = product.description || "";

        mainBranchStatus.value = getProductBranchStatus(
            product.id,
            "main"
        );

        comingSoonBranchStatus.value = getProductBranchStatus(
            product.id,
            "coming-soon"
        );

        productImage.value = "";

        if (existingImageUrl) {
            imagePreview.src = existingImageUrl;
            imagePreviewContainer.hidden = false;
            imagePreviewContainer.style.display = "block";
        } else {
            imagePreview.src = "";
            imagePreviewContainer.hidden = true;
            imagePreviewContainer.style.display = "none";
        }

        $("productFormTitle").textContent = "Edit Product";

        saveProductButton.innerHTML =
            '<i class="fas fa-save"></i> Update Product';

        showFormMessage("");

        openProductForm();

        return;
    }

    // DELETE PRODUCT
    if (deleteButton) {

        const productId = deleteButton.dataset.productId;

        const product = products.find(item =>
            item.id === productId
        );

        if (!product) {
            alert("Product not found.");
            return;
        }

        const confirmed = confirm(
            `Are you sure you want to delete "${product.product_name}"?\n\nThis product will be removed from the active catalog.`
        );

        if (!confirmed) return;

        deleteButton.disabled = true;
        deleteButton.innerHTML = "Deleting...";

        try {

            const { error } = await supabaseClient
                .from("products")
                .update({
                    is_active: false
                })
                .eq("id", productId);

            if (error) throw error;

            alert("Product deleted successfully.");

            await loadProducts();

        } catch (error) {

            console.error("Delete product error:", error);

            alert(
                "Unable to delete product: " +
                (error.message || "Please try again.")
            );

            deleteButton.disabled = false;
            deleteButton.innerHTML =
                '<i class="fas fa-trash"></i> Delete';
        }
    }
});


    /* =========================================
       UPDATE BRANCH AVAILABILITY
    ========================================= */

    async function updateBranchAvailability(
        productId,
        branchCode,
        newStatus,
        selectElement
    ) {

        const branch = getBranch(branchCode);

        if (!branch) {
            alert("Branch not found.");
            return;
        }

        const previousStatus = getProductBranchStatus(
            productId,
            branchCode
        );

        selectElement.disabled = true;

        try {

            const existingRecord = branchAvailability.find(item =>
                item.product_id === productId &&
                item.branch_id === branch.id
            );

            const updateData = {
                product_id: productId,
                branch_id: branch.id,
                availability_status: newStatus
            };

            if (existingRecord) {

                const { data, error } = await supabaseClient
                    .from("branch_product_availability")
                    .update({
                        availability_status: newStatus
                    })
                    .eq("product_id", productId)
                    .eq("branch_id", branch.id)
                    .select(`
                        id,
                        product_id,
                        branch_id,
                        stock_quantity,
                        low_stock_threshold,
                        availability_status
                    `)
                    .single();

                if (error) throw error;

                branchAvailability = branchAvailability.map(item =>
                    item.id === data.id ? data : item
                );

            } else {

                const { data, error } = await supabaseClient
                    .from("branch_product_availability")
                    .insert(updateData)
                    .select(`
                        id,
                        product_id,
                        branch_id,
                        stock_quantity,
                        low_stock_threshold,
                        availability_status
                    `)
                    .single();

                if (error) throw error;

                branchAvailability.push(data);
            }

            renderProducts();
            updateDashboardSummary();

        } catch (error) {

            console.error("Availability update error:", error);

            alert(
                "Unable to update availability: " +
                (error.message || "Please try again.")
            );

            selectElement.value = previousStatus;

        } finally {

            selectElement.disabled = false;
        }
    }


    /* LISTEN FOR BRANCH STATUS CHANGES */

    productTableBody.addEventListener("change", event => {

        const selectElement = event.target.closest(
            ".branch-status-select"
        );

        if (!selectElement) return;

        const productId = selectElement.dataset.productId;
        const branchCode = selectElement.dataset.branchCode;
        const newStatus = selectElement.value;

        updateBranchAvailability(
            productId,
            branchCode,
            newStatus,
            selectElement
        );
    });


    /* =========================================
       DASHBOARD SUMMARY
    ========================================= */

    function updateDashboardSummary() {

    const total = products.length;

    // Count products available in at least one branch.
    const available = products.filter(product => {

        const mainStatus = getProductBranchStatus(
            product.id,
            "main"
        );

        const comingSoonStatus = getProductBranchStatus(
            product.id,
            "coming-soon"
        );

        return (
            mainStatus === "available" ||
            comingSoonStatus === "available"
        );

    }).length;


    // Count products that are out of stock in at least one branch.
    const outOfStock = products.filter(product => {

        const mainStatus = getProductBranchStatus(
            product.id,
            "main"
        );

        const comingSoonStatus = getProductBranchStatus(
            product.id,
            "coming-soon"
        );

        return (
            mainStatus === "out_of_stock" ||
            comingSoonStatus === "out_of_stock"
        );

    }).length;


    totalProducts.textContent = total;
    availableProducts.textContent = available;
    outOfStockProducts.textContent = outOfStock;
}


    /* =========================================
       OPEN AND CLOSE PRODUCT FORM
    ========================================= */

    function openProductForm() {

        productFormContainer.hidden = false;
        productFormContainer.style.display = "block";

        productFormMessage.textContent = "";

        productForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }


    function closeForm() {

    productForm.reset();

    selectedImage = null;
    editingProductId = null;
    existingImageUrl = null;

    imagePreviewContainer.hidden = true;
    imagePreviewContainer.style.display = "none";
    imagePreview.src = "";

    productFormMessage.textContent = "";

    $("productFormTitle").textContent = "Add New Product";

    saveProductButton.innerHTML =
        '<i class="fas fa-save"></i> Save Product';

    productFormContainer.hidden = true;
    productFormContainer.style.display = "none";
}


    addProductButton.addEventListener("click", openProductForm);

    closeProductForm.addEventListener("click", closeForm);

    cancelProductButton.addEventListener("click", closeForm);


    /* =========================================
       IMAGE PREVIEW
    ========================================= */

    productImage.addEventListener("change", () => {

        const file = productImage.files[0];

        if (!file) {
            selectedImage = null;
            imagePreviewContainer.hidden = true;
            imagePreviewContainer.style.display = "none";
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            showFormMessage(
                "Please select a JPG, PNG, or WEBP image."
            );

            productImage.value = "";
            selectedImage = null;
            imagePreviewContainer.hidden = true;
            imagePreviewContainer.style.display = "none";

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            showFormMessage(
                "Image size must not exceed 5MB."
            );

            productImage.value = "";
            selectedImage = null;
            imagePreviewContainer.hidden = true;
            imagePreviewContainer.style.display = "none";

            return;
        }

        selectedImage = file;

        const reader = new FileReader();

        reader.onload = event => {
            imagePreview.src = event.target.result;
            imagePreviewContainer.hidden = false;
            imagePreviewContainer.style.display = "block";
        };

        reader.readAsDataURL(file);

        productFormMessage.textContent = "";
    });


    /* =========================================
       UPLOAD PRODUCT IMAGE
    ========================================= */

    async function uploadProductImage(file) {

        const safeFileName = file.name
            .replace(/[^a-zA-Z0-9._-]/g, "-");

        const filePath =
            `products/${Date.now()}-${safeFileName}`;

        const { error: uploadError } = await supabaseClient
            .storage
            .from("product-images")
            .upload(filePath, file, {
                cacheControl: "3600",
                upsert: false
            });

        if (uploadError) throw uploadError;

        const { data } = supabaseClient
            .storage
            .from("product-images")
            .getPublicUrl(filePath);

        return {
            imageUrl: data.publicUrl,
            filePath
        };
    }


    /* =========================================
   ADD AND UPDATE PRODUCT
========================================= */

productForm.addEventListener("submit", async event => {

    event.preventDefault();

    const name = productName.value.trim();
    const category = productCategory.value;
    const description = productDescription.value.trim();

    const mainStatus = mainBranchStatus.value;
    const comingStatus = comingSoonBranchStatus.value;

    if (!name || !category) {
        showFormMessage(
            "Please complete the product name and category."
        );
        return;
    }

    const isEditing = Boolean(editingProductId);

    saveProductButton.disabled = true;
    saveProductButton.textContent =
        isEditing ? "Updating..." : "Saving...";

    productFormMessage.textContent = "";

    let uploadedFilePath = null;

    try {

        let imageUrl = existingImageUrl;

        // Upload a new image if selected
        if (selectedImage) {

            const uploadedImage =
                await uploadProductImage(selectedImage);

            imageUrl = uploadedImage.imageUrl;
            uploadedFilePath = uploadedImage.filePath;
        }

        const productData = {
            product_name: name,
            category,
            description: description || null,
            image_url: imageUrl,
            updated_at: new Date().toISOString()
        };

        let productId = editingProductId;

        // ADD NEW PRODUCT
        if (!isEditing) {

            const { data: newProduct, error } =
                await supabaseClient
                    .from("products")
                    .insert({
                        ...productData,
                        stock_quantity: 0,
                        low_stock_threshold: 5,
                        is_active: true
                    })
                    .select("id")
                    .single();

            if (error) throw error;

            productId = newProduct.id;

        } else {

            // UPDATE EXISTING PRODUCT
            const { error } = await supabaseClient
                .from("products")
                .update(productData)
                .eq("id", productId);

            if (error) throw error;
        }

        // UPDATE BOTH BRANCH AVAILABILITY RECORDS
        const mainBranch = getBranch("main");
        const comingBranch = getBranch("coming-soon");

        const availabilityRecords = [
            {
                product_id: productId,
                branch_id: mainBranch.id,
                availability_status: mainStatus
            },
            {
                product_id: productId,
                branch_id: comingBranch.id,
                availability_status: comingStatus
            }
        ];

        const { error: availabilityError } =
            await supabaseClient
                .from("branch_product_availability")
                .upsert(
                    availabilityRecords,
                    {
                        onConflict: "product_id,branch_id"
                    }
                );

        if (availabilityError) throw availabilityError;

        showFormMessage(
            isEditing
                ? "Product updated successfully!"
                : "Product added successfully!",
            "success"
        );

        await loadProducts();

        setTimeout(() => {
            closeForm();
        }, 1000);

    } catch (error) {

        console.error("Product save error:", error);

        // Remove a newly uploaded image if saving failed
        if (uploadedFilePath) {

            const { error: cleanupError } =
                await supabaseClient
                    .storage
                    .from("product-images")
                    .remove([uploadedFilePath]);

            if (cleanupError) {
                console.error(
                    "Image cleanup error:",
                    cleanupError
                );
            }
        }

        showFormMessage(
            error.message || "Unable to save product."
        );

    } finally {

        saveProductButton.disabled = false;

        saveProductButton.innerHTML =
            editingProductId
                ? '<i class="fas fa-save"></i> Update Product'
                : '<i class="fas fa-save"></i> Save Product';
    }
});


    /* =========================================
       SEARCH AND FILTER
    ========================================= */

    productSearch.addEventListener("input", renderProducts);

    statusFilter.addEventListener("change", renderProducts);


    /* =========================================
       LOGOUT
    ========================================= */

    logoutButton.addEventListener("click", async event => {

        event.preventDefault();

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            console.error("Logout error:", error);
            alert("Unable to log out. Please try again.");
            return;
        }

        window.location.replace("login.html");
    });


    /* =========================================
       MOBILE SIDEBAR
    ========================================= */

    menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("show");
});


    /* =========================================
       DATE AND YEAR
    ========================================= */

    const currentDate = $("currentDate");
    const currentYear = $("currentYear");

    if (currentDate) {
        currentDate.textContent = new Date().toLocaleDateString(
            "en-PH",
            {
                year: "numeric",
                month: "long",
                day: "numeric"
            }
        );
    }

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    /* =========================================
       INITIAL LOAD
    ========================================= */

    try {

    await loadBranches();
    await loadCategories();
    await loadProducts();

    // Load the separate Blessing Pharma AI database
    try {
        await loadAIProducts();
        await loadInventory();
    } catch (aiError) {
        console.error("AI database loading error:", aiError);
        alert(
            "The public dashboard loaded, but the AI database could not be loaded: " +
            aiError.message
        );
    }

} catch (error) {

        console.error("Dashboard loading error:", error);

        productTableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;">
                    Unable to load dashboard data.
                </td>
            </tr>
        `;
    }
}


/* =========================================
   START DASHBOARD AFTER AUTH CHECK
========================================= */

(async () => {

    try {

        const authorized = await protectDashboard();

        if (authorized) {
            await initializeDashboard();
        }

    } catch (error) {

        console.error("Dashboard initialization error:", error);

        window.location.replace("login.html");
    }

})();
