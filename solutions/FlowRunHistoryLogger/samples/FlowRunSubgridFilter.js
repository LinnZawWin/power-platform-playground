// Flow Run Subgrid Filter
// Filters a Flow Run (lzw_flowrun) subgrid that has no relationship to the form's table,
// using the Trigger Table and Trigger Record ID columns written by the Flow Run History Logger.
// UNSUPPORTED: setFilterXml is not part of the documented Client API and may stop working.
var FlowRunSubgrid = FlowRunSubgrid || {};
(function (ns) {
    "use strict";
    var GRID = "FlowRuns";
    var TAB = "tab_flowruns";

    ns.onLoad = function (executionContext) {
        var formContext = executionContext.getFormContext();
        var tab = formContext.ui.tabs.get(TAB);
        var id = formContext.data.entity.getId();
        if (!id) {
            if (tab) { tab.setVisible(false); } // nothing to show until the row is saved
            return;
        }
        if (tab) { tab.setVisible(true); }
        applyFilter(formContext, 0);
    };

    function applyFilter(formContext, attempt) {
        var grid = formContext.getControl(GRID);
        if (!grid || typeof grid.setFilterXml !== "function") {
            if (attempt < 10) { setTimeout(function () { applyFilter(formContext, attempt + 1); }, 500); }
            return;
        }
        var recordId = formContext.data.entity.getId().replace(/[{}]/g, "").toLowerCase();
        var table = formContext.data.entity.getEntityName();
        var filter =
            '<filter type="and">' +
            '<condition attribute="lzw_triggertable" operator="eq" value="' + table + '" />' +
            '<condition attribute="lzw_triggerrecordid" operator="eq" value="' + recordId + '" />' +
            '</filter>';
        grid.setFilterXml(filter);
        grid.refresh();
    }
})(FlowRunSubgrid);
