import { ReportsService } from './service.js';

async function runTests() {
  console.log('🧪 Starting ReportsService integration tests against remote Neon DB...');
  try {
    const dashboard = await ReportsService.getDashboard({});
    console.log('✅ getDashboard succeeded:');
    console.log(`   - Total Vehicles: ${dashboard.vehicles.total}`);
    console.log(`   - Available Vehicles: ${dashboard.vehicles.available}`);
    console.log(`   - Active Trips: ${dashboard.trips.active}`);
    console.log(`   - Fuel Cost: ₹${dashboard.financials.totalFuelCost}`);
    console.log(`   - Maint Cost: ₹${dashboard.financials.totalMaintenanceCost}`);
    console.log(`   - Total Operational Cost: ₹${dashboard.financials.totalOperationalCost}`);
    console.log(`   - Utilization Rate: ${dashboard.utilizationRate}%`);

    const reports = await ReportsService.getFleetUtilization({});
    console.log(`✅ getFleetUtilization succeeded. Total vehicle report records: ${reports.length}`);
    if (reports.length > 0) {
      console.log('   - Sample Vehicle Report Item:', JSON.stringify(reports[0], null, 2));
    }

    const csv = await ReportsService.getExportCSV({});
    console.log('✅ getExportCSV succeeded.');
    console.log('   - CSV Header Preview:', csv.split('\n')[0]);
    if (csv.split('\n')[1]) {
      console.log('   - CSV Data Row Preview:', csv.split('\n')[1]);
    }

    console.log('\n🎉 All ReportsService tests passed successfully!');
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  }
}

runTests();
