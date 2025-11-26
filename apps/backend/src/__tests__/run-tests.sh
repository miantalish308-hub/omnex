#!/bin/bash

# Test Runner Script for Omnex ERP
# Runs tests module by module, then integration tests, then E2E tests

echo "🧪 Starting Comprehensive Test Suite for Omnex ERP"
echo "=================================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Track test results
PASSED=0
FAILED=0

# Function to run tests for a module
run_module_tests() {
    local module_name=$1
    local test_file=$2
    
    echo -e "${YELLOW}Testing Module: ${module_name}${NC}"
    echo "----------------------------------------"
    
    if npm test -- --testPathPattern="$test_file" --verbose; then
        echo -e "${GREEN}✅ ${module_name} tests passed${NC}"
        ((PASSED++))
    else
        echo -e "${RED}❌ ${module_name} tests failed${NC}"
        ((FAILED++))
    fi
    echo ""
}

# Phase 1: Unit Tests - Module by Module
echo "📦 Phase 1: Unit Testing (Module-by-Module)"
echo "============================================="
echo ""

# Module 1: Authentication & Authorization
run_module_tests "1. Authentication & Authorization" "auth.test"

# Module 2: User Management
run_module_tests "2. User Management" "user.test"

# Module 3: Yarn Management
run_module_tests "3. Yarn Management" "yarn.test"

# Module 4: Knitting Department
run_module_tests "4. Knitting Department" "knitting.test"

# Module 5: Dyeing Department
run_module_tests "5. Dyeing Department" "dyeing.test"

# Module 6: Fabric Store
run_module_tests "6. Fabric Store" "fabric.test"

# Module 7: Articles & SKU
run_module_tests "7. Articles & SKU" "article.test"

# Module 8: Cutting Department
run_module_tests "8. Cutting Department" "cutting.test"

# Module 9: Printing & Embroidery
run_module_tests "9. Printing & Embroidery" "printing.test"

# Module 10: Bundling & Finishing
run_module_tests "10. Bundling & Finishing" "bundling.test"

# Module 11: Sales Orders
run_module_tests "11. Sales Orders" "sales.test"

# Module 12: Dispatch Management
run_module_tests "12. Dispatch Management" "dispatch.test"

# Module 13: Shipments
run_module_tests "13. Shipments" "shipment.test"

# Module 14: Finance & Ledger
run_module_tests "14. Finance & Ledger" "ledger.test"

# Module 15: Payments
run_module_tests "15. Payments" "payment.test"

# Module 16: Cheque Management
run_module_tests "16. Cheque Management" "cheque.test"

# Module 17: Customers & Vendors
run_module_tests "17. Customers & Vendors" "entity.test"

# Module 18: Reports
run_module_tests "18. Reports" "report.test"

# Module 19: Barcode & Scanning
run_module_tests "19. Barcode & Scanning" "barcode.test"

# Module 20: Dashboard
run_module_tests "20. Dashboard" "dashboard.test"

# Phase 2: Integration Tests
echo "🔗 Phase 2: Integration Testing"
echo "================================="
echo ""

if npm test -- --testPathPattern="integration" --verbose; then
    echo -e "${GREEN}✅ Integration tests passed${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ Integration tests failed${NC}"
    ((FAILED++))
fi
echo ""

# Phase 3: E2E Tests
echo "🌐 Phase 3: End-to-End Testing"
echo "==============================="
echo ""

if npm test -- --testPathPattern="e2e" --verbose; then
    echo -e "${GREEN}✅ E2E tests passed${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ E2E tests failed${NC}"
    ((FAILED++))
fi
echo ""

# Summary
echo "=================================================="
echo "📊 Test Summary"
echo "=================================================="
echo -e "${GREEN}Passed: ${PASSED}${NC}"
echo -e "${RED}Failed: ${FAILED}${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}⚠️  Some tests failed. Please review the output above.${NC}"
    exit 1
fi

