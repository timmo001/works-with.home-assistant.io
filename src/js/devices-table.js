// Devices Table Sorting, Filtering and Pagination
(function () {
  let currentSort = { column: null, direction: 'asc' };
  let currentPage = 1;
  let itemsPerPage = 25;
  let filteredRows = [];
  const multiSelects = {};

  // MultiSelect class to manage custom dropdown behavior
  class MultiSelect {
    constructor(container) {
      this.container = container;
      this.id = container.id;
      this.placeholder = container.dataset.placeholder || "Select...";
      this.toggle = container.querySelector(".multi-select-toggle");
      this.label = container.querySelector(".multi-select-label");
      this.dropdown = container.querySelector(".multi-select-dropdown");
      this.optionsContainer = container.querySelector(".multi-select-options");
      this.selectedValues = new Set();

      this.init();
    }

    init() {
      // Toggle dropdown on button click
      this.toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleDropdown();
      });

      // Handle checkbox changes
      this.optionsContainer.addEventListener("change", (e) => {
        if (e.target.type === "checkbox") {
          this.handleCheckboxChange(e.target);
        }
      });

      // Prevent dropdown from closing when clicking inside
      this.dropdown.addEventListener("click", (e) => {
        e.stopPropagation();
      });
    }

    toggleDropdown() {
      const isOpen = this.container.classList.contains("open");

      // Close all other dropdowns
      Object.values(multiSelects).forEach((ms) => {
        if (ms !== this) {
          ms.close();
        }
      });

      if (isOpen) {
        this.close();
      } else {
        this.open();
      }
    }

    open() {
      this.container.classList.add("open");
    }

    close() {
      this.container.classList.remove("open");
    }

    handleCheckboxChange(checkbox) {
      if (checkbox.checked) {
        this.selectedValues.add(checkbox.value);
      } else {
        this.selectedValues.delete(checkbox.value);
      }
      this.updateLabel();
      currentPage = 1;
      filterTable();
    }

    updateLabel() {
      const count = this.selectedValues.size;
      if (count === 0) {
        this.label.textContent = this.placeholder;
        this.container.classList.remove("has-selection");
      } else if (count === 1) {
        this.label.textContent = Array.from(this.selectedValues)[0];
        this.container.classList.add("has-selection");
      } else {
        this.label.textContent = `${count} selected`;
        this.container.classList.add("has-selection");
      }
    }

    getSelectedValues() {
      return Array.from(this.selectedValues);
    }

    clearSelection() {
      this.selectedValues.clear();
      this.optionsContainer
        .querySelectorAll('input[type="checkbox"]')
        .forEach((cb) => {
          cb.checked = false;
        });
      this.updateLabel();
    }

    addOption(value, text) {
      const label = document.createElement("label");
      label.className = "multi-select-option";
      label.innerHTML = `
        <input type="checkbox" value="${value}" />
        <span class="multi-select-option-text">${text}</span>
        <span class="multi-select-option-count"></span>
      `;
      this.optionsContainer.appendChild(label);
    }

    updateOptionCounts(counts) {
      this.optionsContainer
        .querySelectorAll(".multi-select-option")
        .forEach((option) => {
          const checkbox = option.querySelector('input[type="checkbox"]');
          const countSpan = option.querySelector(".multi-select-option-count");
          const value = checkbox.value;
          const count = counts[value] || 0;
          countSpan.textContent = `(${count})`;
        });
    }
  }

  // Close dropdowns when clicking outside
  document.addEventListener("click", () => {
    Object.values(multiSelects).forEach((ms) => ms.close());
  });

  // Initialize on page load
  document.addEventListener("DOMContentLoaded", function () {
    initializeMultiSelects();
    initializeFilters();
    initializeSorting();
    initializePagination();

    // Initial filter to set up filteredRows
    filterTable();

    // Set up search functionality
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        currentPage = 1;
        filterTable();
      });
    }

    // Set up clear filters button
    const clearFiltersBtn = document.getElementById("clearFilters");
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener("click", clearAllFilters);
    }

    // Set up items per page selector
    const itemsPerPageSelect = document.getElementById("itemsPerPage");
    if (itemsPerPageSelect) {
      itemsPerPageSelect.addEventListener("change", function () {
        itemsPerPage = parseInt(this.value);
        currentPage = 1;
        applyPagination();
      });
    }
  });

  // Initialize MultiSelect instances
  function initializeMultiSelects() {
    const multiSelectContainers = document.querySelectorAll(".multi-select");
    multiSelectContainers.forEach((container) => {
      multiSelects[container.id] = new MultiSelect(container);
    });
  }

  // Initialize filter options
  function initializeFilters() {
    const table = document.getElementById('devicesTable');
    if (!table) return;

    const rows = table.querySelectorAll('tbody tr');
    const protocols = new Set();
    const deviceTypes = new Set();
    const secondaryDeviceTypes = new Set();
    const regions = new Set();

    rows.forEach(row => {
      const rowProtocols = row.dataset.protocols || '';
      const deviceType = row.dataset.deviceType;
      const rowSecondaryDeviceTypes = row.dataset.secondaryDeviceTypes || '';
      const rowRegions = row.dataset.regions || '';

      // Parse protocols (comma-separated)
      if (rowProtocols) {
        rowProtocols.split(',').forEach(protocol => {
          const trimmed = protocol.trim();
          if (trimmed) protocols.add(trimmed);
        });
      }

      if (deviceType) deviceTypes.add(deviceType);

      // Parse secondary device types (comma-separated)
      if (rowSecondaryDeviceTypes) {
        rowSecondaryDeviceTypes.split(',').forEach(type => {
          const trimmed = type.trim();
          if (trimmed) secondaryDeviceTypes.add(trimmed);
        });
      }

      // Parse regions (comma-separated)
      if (rowRegions) {
        rowRegions.split(',').forEach(region => {
          const trimmed = region.trim();
          if (trimmed) regions.add(trimmed);
        });
      }
    });

    // Populate protocol filter
    const protocolFilter = multiSelects["protocolFilter"];
    if (protocolFilter) {
      Array.from(protocols)
        .sort()
        .forEach((protocol) => {
          protocolFilter.addOption(protocol, protocol);
        });
    }

    // Populate device type filter
    const deviceTypeFilter = multiSelects["deviceTypeFilter"];
    if (deviceTypeFilter) {
      Array.from(deviceTypes)
        .sort()
        .forEach((type) => {
          deviceTypeFilter.addOption(type, type);
        });
    }

    // Populate secondary device type filter
    const secondaryDeviceTypeFilter = multiSelects["secondaryDeviceTypeFilter"];
    if (secondaryDeviceTypeFilter) {
      Array.from(secondaryDeviceTypes)
        .sort()
        .forEach((type) => {
          secondaryDeviceTypeFilter.addOption(type, type);
        });
    }

    // Populate region filter
    const regionFilter = multiSelects["regionFilter"];
    if (regionFilter) {
      Array.from(regions)
        .sort()
        .forEach((region) => {
          regionFilter.addOption(region, region);
        });
    }
  }

  // Initialize sorting
  function initializeSorting() {
    const sortableHeaders = document.querySelectorAll('.sortable');

    sortableHeaders.forEach(header => {
      header.addEventListener('click', function () {
        const column = this.dataset.sort;
        sortTable(column);
      });
    });
  }

  // Initialize pagination controls
  function initializePagination() {
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (currentPage > 1) {
          currentPage--;
          applyPagination();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        const totalPages = Math.ceil(filteredRows.length / itemsPerPage);
        if (currentPage < totalPages) {
          currentPage++;
          applyPagination();
        }
      });
    }
  }

  // Sort table by column
  function sortTable(column) {
    const table = document.getElementById('devicesTable');
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));

    // Determine sort direction
    if (currentSort.column === column) {
      currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
      currentSort.column = column;
      currentSort.direction = 'asc';
    }

    // Get column index
    const headers = Array.from(table.querySelectorAll('th'));
    const columnIndex = headers.findIndex(h => h.dataset.sort === column);

    if (columnIndex === -1) return;

    // Sort rows
    rows.sort((a, b) => {
      let aValue = a.cells[columnIndex].textContent.trim();
      let bValue = b.cells[columnIndex].textContent.trim();

      // Handle empty values
      if (!aValue) return 1;
      if (!bValue) return -1;

      if (aValue < bValue) return currentSort.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return currentSort.direction === 'asc' ? 1 : -1;
      return 0;
    });

    // Re-append sorted rows
    rows.forEach(row => tbody.appendChild(row));

    // Update sort indicators
    updateSortIndicators();

    // Re-apply filter and pagination after sort
    currentPage = 1;
    filterTable();
  }

  // Update sort indicator icons
  function updateSortIndicators() {
    const sortableHeaders = document.querySelectorAll('.sortable');

    sortableHeaders.forEach(header => {
      header.classList.remove('sort-asc', 'sort-desc');

      if (header.dataset.sort === currentSort.column) {
        header.classList.add(`sort-${currentSort.direction}`);
      }
    });
  }

  // Filter table based on search and filters
  function filterTable() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const brandFilter = multiSelects["brandFilter"]?.getSelectedValues() || [];
    const protocolFilter =
      multiSelects["protocolFilter"]?.getSelectedValues() || [];
    const deviceTypeFilter =
      multiSelects["deviceTypeFilter"]?.getSelectedValues() || [];
    const secondaryDeviceTypeFilter =
      multiSelects["secondaryDeviceTypeFilter"]?.getSelectedValues() || [];
    const regionFilter =
      multiSelects["regionFilter"]?.getSelectedValues() || [];

    const table = document.getElementById('devicesTable');
    if (!table) return;

    const rows = table.querySelectorAll('tbody tr');
    filteredRows = [];

    rows.forEach(row => {
      const searchData = row.dataset.search || "";
      const brand = row.dataset.brand || "";
      const rowProtocols = row.dataset.protocols || "";
      const deviceType = row.dataset.deviceType || "";
      const rowSecondaryDeviceTypes = row.dataset.secondaryDeviceTypes || "";
      const rowRegions = row.dataset.regions || "";

      const matchesSearch =
        searchTerm === "" || searchData.includes(searchTerm);

      // Brand filter: match if no filter selected OR brand is in selected values
      const matchesBrand =
        brandFilter.length === 0 || brandFilter.includes(brand);

      // Protocol filter: match if no filter selected OR any row protocol matches any selected protocol
      const rowProtocolList = rowProtocols
        .split(",")
        .map((p) => p.trim())
        .filter((p) => p);
      const matchesProtocol =
        protocolFilter.length === 0 ||
        rowProtocolList.some((p) => protocolFilter.includes(p));

      // Device type filter: match if no filter selected OR device type is in selected values
      const matchesDeviceType =
        deviceTypeFilter.length === 0 || deviceTypeFilter.includes(deviceType);

      // Secondary device type filter: match if no filter selected OR any row secondary type matches any selected type
      const rowSecondaryTypeList = rowSecondaryDeviceTypes
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t);
      const matchesSecondaryDeviceType =
        secondaryDeviceTypeFilter.length === 0 ||
        rowSecondaryTypeList.some((t) => secondaryDeviceTypeFilter.includes(t));

      // Region filter: match if no filter selected OR any row region matches any selected region
      const rowRegionList = rowRegions
        .split(",")
        .map((r) => r.trim())
        .filter((r) => r);
      const matchesRegion =
        regionFilter.length === 0 ||
        rowRegionList.some((r) => regionFilter.includes(r));

      if (
        matchesSearch &&
        matchesBrand &&
        matchesProtocol &&
        matchesDeviceType &&
        matchesSecondaryDeviceType &&
        matchesRegion
      ) {
        filteredRows.push(row);
      }
    });

    // Update filter option counts
    updateFilterCounts(rows, searchTerm, brandFilter, protocolFilter, deviceTypeFilter, secondaryDeviceTypeFilter, regionFilter);

    applyPagination();
  }

  // Update filter dropdown option counts
  function updateFilterCounts(
    rows,
    searchTerm,
    currentBrands,
    currentProtocols,
    currentDeviceTypes,
    currentSecondaryDeviceTypes,
    currentRegions
  ) {
    // Check if any filters are active
    const hasActiveFilters =
      searchTerm !== "" ||
      currentBrands.length > 0 ||
      currentProtocols.length > 0 ||
      currentDeviceTypes.length > 0 ||
      currentSecondaryDeviceTypes.length > 0 ||
      currentRegions.length > 0;

    // Show/hide clear button based on active filters
    const clearBtn = document.getElementById("clearFilters");
    if (clearBtn) {
      clearBtn.style.display = hasActiveFilters ? "inline-flex" : "none";
    }

    const brandCounts = {};
    const protocolCounts = {};
    const deviceTypeCounts = {};
    const secondaryDeviceTypeCounts = {};
    const regionCounts = {};

    // Count how many devices would match if each filter option were selected
    rows.forEach((row) => {
      const searchData = row.dataset.search || "";
      const brand = row.dataset.brand || "";
      const rowProtocols = row.dataset.protocols || "";
      const deviceType = row.dataset.deviceType || "";
      const rowSecondaryDeviceTypes = row.dataset.secondaryDeviceTypes || "";
      const rowRegions = row.dataset.regions || "";

      const matchesSearch =
        searchTerm === "" || searchData.includes(searchTerm);
      if (!matchesSearch) return;

      const rowProtocolList = rowProtocols
        .split(",")
        .map((p) => p.trim())
        .filter((p) => p);
      const rowSecondaryTypeList = rowSecondaryDeviceTypes
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t);
      const rowRegionList = rowRegions
        .split(",")
        .map((r) => r.trim())
        .filter((r) => r);

      const matchesBrand =
        currentBrands.length === 0 || currentBrands.includes(brand);
      const matchesProtocol =
        currentProtocols.length === 0 ||
        rowProtocolList.some((p) => currentProtocols.includes(p));
      const matchesDeviceType =
        currentDeviceTypes.length === 0 ||
        currentDeviceTypes.includes(deviceType);
      const matchesSecondaryDeviceType =
        currentSecondaryDeviceTypes.length === 0 ||
        rowSecondaryTypeList.some((t) =>
          currentSecondaryDeviceTypes.includes(t)
        );
      const matchesRegion =
        currentRegions.length === 0 ||
        rowRegionList.some((r) => currentRegions.includes(r));

      // Count for brand filter (if other filters match)
      if (
        matchesProtocol &&
        matchesDeviceType &&
        matchesSecondaryDeviceType &&
        matchesRegion &&
        brand
      ) {
        brandCounts[brand] = (brandCounts[brand] || 0) + 1;
      }

      // Count for protocol filter (if other filters match)
      if (
        matchesBrand &&
        matchesDeviceType &&
        matchesSecondaryDeviceType &&
        matchesRegion
      ) {
        rowProtocolList.forEach((protocol) => {
          if (protocol) {
            protocolCounts[protocol] = (protocolCounts[protocol] || 0) + 1;
          }
        });
      }

      // Count for device type filter (if other filters match)
      if (
        matchesBrand &&
        matchesProtocol &&
        matchesSecondaryDeviceType &&
        matchesRegion &&
        deviceType
      ) {
        deviceTypeCounts[deviceType] = (deviceTypeCounts[deviceType] || 0) + 1;
      }

      // Count for secondary device type filter (if other filters match)
      if (
        matchesBrand &&
        matchesProtocol &&
        matchesDeviceType &&
        matchesRegion
      ) {
        rowSecondaryTypeList.forEach((type) => {
          if (type) {
            secondaryDeviceTypeCounts[type] =
              (secondaryDeviceTypeCounts[type] || 0) + 1;
          }
        });
      }

      // Count for region filter (if other filters match)
      if (
        matchesBrand &&
        matchesProtocol &&
        matchesDeviceType &&
        matchesSecondaryDeviceType
      ) {
        rowRegionList.forEach((region) => {
          if (region) {
            regionCounts[region] = (regionCounts[region] || 0) + 1;
          }
        });
      }
    });

    // Update MultiSelect option counts
    if (multiSelects["brandFilter"]) {
      multiSelects["brandFilter"].updateOptionCounts(brandCounts);
    }
    if (multiSelects["protocolFilter"]) {
      multiSelects["protocolFilter"].updateOptionCounts(protocolCounts);
    }
    if (multiSelects["deviceTypeFilter"]) {
      multiSelects["deviceTypeFilter"].updateOptionCounts(deviceTypeCounts);
    }
    if (multiSelects["secondaryDeviceTypeFilter"]) {
      multiSelects["secondaryDeviceTypeFilter"].updateOptionCounts(
        secondaryDeviceTypeCounts
      );
    }
    if (multiSelects["regionFilter"]) {
      multiSelects["regionFilter"].updateOptionCounts(regionCounts);
    }
  }

  // Clear all filters
  function clearAllFilters() {
    const searchInput = document.getElementById("searchInput");
    if (searchInput) searchInput.value = "";

    // Clear all multi-select filters
    Object.values(multiSelects).forEach((ms) => ms.clearSelection());

    currentPage = 1;
    filterTable();
  }

  // Apply pagination to filtered rows
  function applyPagination() {
    const table = document.getElementById('devicesTable');
    if (!table) return;

    const allRows = table.querySelectorAll('tbody tr');
    const totalPages = Math.ceil(filteredRows.length / itemsPerPage);

    // Ensure current page is valid
    if (currentPage > totalPages && totalPages > 0) {
      currentPage = totalPages;
    }
    if (currentPage < 1) {
      currentPage = 1;
    }

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;

    // Hide all rows first
    allRows.forEach(row => {
      row.style.display = 'none';
    });

    // Show only the rows for the current page
    filteredRows.forEach((row, index) => {
      if (index >= startIndex && index < endIndex) {
        row.style.display = '';
      }
    });

    updatePaginationControls(totalPages);
    updateDeviceCount();
  }

  // Update pagination controls
  function updatePaginationControls(totalPages) {
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    const pageInfo = document.getElementById('pageInfo');
    const paginationContainer = document.querySelector('.pagination-controls');

    if (prevBtn) {
      prevBtn.disabled = currentPage <= 1;
    }

    if (nextBtn) {
      nextBtn.disabled = currentPage >= totalPages;
    }

    if (pageInfo) {
      if (totalPages === 0) {
        pageInfo.textContent = 'Page 0 of 0';
      } else {
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
      }
    }

    // Hide pagination if only one page
    if (paginationContainer) {
      paginationContainer.style.display = totalPages <= 1 ? 'none' : 'flex';
    }

    // Update page numbers
    updatePageNumbers(totalPages);
  }

  // Update page number buttons
  function updatePageNumbers(totalPages) {
    const pageNumbersContainer = document.getElementById('pageNumbers');
    if (!pageNumbersContainer) return;

    pageNumbersContainer.innerHTML = '';

    // Calculate which page numbers to show
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    // Adjust to always show 5 pages if possible
    if (endPage - startPage < 4) {
      if (startPage === 1) {
        endPage = Math.min(totalPages, startPage + 4);
      } else if (endPage === totalPages) {
        startPage = Math.max(1, endPage - 4);
      }
    }

    // First page and ellipsis
    if (startPage > 1) {
      pageNumbersContainer.appendChild(createPageButton(1));
      if (startPage > 2) {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'page-ellipsis';
        ellipsis.textContent = '...';
        pageNumbersContainer.appendChild(ellipsis);
      }
    }

    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
      pageNumbersContainer.appendChild(createPageButton(i));
    }

    // Last page and ellipsis
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'page-ellipsis';
        ellipsis.textContent = '...';
        pageNumbersContainer.appendChild(ellipsis);
      }
      pageNumbersContainer.appendChild(createPageButton(totalPages));
    }
  }

  // Create a page number button
  function createPageButton(pageNum) {
    const button = document.createElement('button');
    button.className = 'page-number' + (pageNum === currentPage ? ' active' : '');
    button.textContent = pageNum;
    button.addEventListener('click', function () {
      currentPage = pageNum;
      applyPagination();
    });
    return button;
  }

  // Update device count display
  function updateDeviceCount() {
    const table = document.getElementById('devicesTable');
    if (!table) return;

    const totalRows = table.querySelectorAll('tbody tr').length;
    const visibleOnPage = document.querySelectorAll('#devicesTable tbody tr:not([style*="display: none"])').length;

    const visibleCountEl = document.getElementById('visibleCount');
    const totalCountEl = document.getElementById('totalCount');
    const filteredCountEl = document.getElementById('filteredCount');

    if (visibleCountEl) visibleCountEl.textContent = visibleOnPage;
    if (totalCountEl) totalCountEl.textContent = totalRows;
    if (filteredCountEl) filteredCountEl.textContent = filteredRows.length;
  }
})();
