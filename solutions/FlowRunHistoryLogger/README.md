# Flow Run History Logger

Logs Dataverse-triggered cloud flow runs as **Flow Run** activities (`lzw_flowrun`) linked to the row that triggered them, so run history can be seen on the record in a model-driven app.

It reads the system **FlowRun** table (cloud flow run history in Dataverse) every hour, so the flows being monitored need no changes.

## Install

| File | Use |
|---|---|
| `release/FlowRunHistoryLogger_1_0_3_0_managed.zip` | Test and production environments |
| `release/FlowRunHistoryLogger_1_0_3_0.zip` | Development environments (unmanaged) |
| `src/` | Unpacked source (`pac solution pack --zipfile <zip> --folder src`) |

1. Import the solution (make.powerapps.com > Solutions > Import).
2. When prompted, create or select connections for the two connection references:
   - **Microsoft Dataverse** (`lzw_MicrosoftDataverse`)
   - **HTTP with Microsoft Entra ID (preauthorized)** (`lzw_HTTPwithMicrosoftEntraIDpreauthorized`). The flow calls `https://api.flow.microsoft.com`, so the connection's base resource URL must be that host.
3. Turn on the flow **Flow Run History Logger - Scheduled**.
4. Add the Flow Run activity to the timeline (or a subgrid) on the forms of the tables your flows trigger on.

## Requirements

- **Cloud flow run history in Dataverse** must be on (FlowRun time to live is not Disabled). Only solution-aware flows write to FlowRun. [Microsoft Learn](https://learn.microsoft.com/power-automate/dataverse/cloud-flow-run-metadata)
- The user who owns the connections needs:
  - organisation-level Read on the **Flow Run** table, to see other owners' runs;
  - access to the run history of the flows being logged (owner, co-owner or admin), for the run details call;
  - a premium Power Automate licence (the flow uses the HTTP action).
- Regarding is set only for tables that have activities enabled and are not activities themselves. For other tables, **Trigger Table** and **Trigger Record ID** still identify the row.

## What is captured

| Column | Source |
|---|---|
| Subject | Flow name and run ID |
| Flow Run (lookup) | System FlowRun row (expires with its time to live) |
| Flow Run URL | Link to the run in Power Automate (works while the run history exists, 28 days) |
| Actual Start / Actual End | FlowRun start and end time |
| Duration (ms), Run Status, Error Code, Error Message | FlowRun |
| Flow Run Created On | FlowRun created on (used as the flow's watermark) |
| Trigger | Create, Update, Delete (from SdkMessage) or Select (manual runs) |
| Trigger Table, Trigger Record ID | Trigger inputs and outputs |
| Triggering User | `RunAsSystemUserId` from the trigger outputs |
| Regarding | Triggering row, when the table supports it |

## Tables without activities (unsupported subgrid filter)

For a table that does not have activities enabled, Regarding can't be set. To show its runs on its form:

1. Create a Flow Run view (for example **Flow Runs (Record Subgrid)**) with the columns you want.
2. Add a new tab to the table's main form. Name the tab `tab_flowruns` and give it a subgrid named `FlowRuns` that targets **Flow Run** with that view, showing **All records** (no relationship).
3. Add `samples/FlowRunSubgridFilter.js` as a web resource. Register `FlowRunSubgrid.onLoad` on the form's OnLoad event with **Pass execution context** ticked.

The script filters the subgrid with `lzw_triggertable` = the form's table and `lzw_triggerrecordid` = the row's ID, using `setFilterXml`. `setFilterXml` is **not** part of the documented Client API, so it may stop working after a platform update. The tab is hidden while a new row is being created.

## Dependencies

The only external dependency is the system **FlowRun** table (solution `MicrosoftFlowExtensionsOnline` 1.10.22.2 or later), which ships with Power Automate in Dataverse environments. The table's columns, forms, views and relationships are listed individually, so the environment-specific Regarding relationships are not exported; Dataverse creates Regarding relationships for the target's activity-enabled tables on import.

Tested: the managed package installs into a clean environment and upgrades from 1.0.2.0 with no missing dependencies.

### Packaging note

In the development environment the table is in the solution with *Do not include subcomponents* (behaviour 1). An export made that way lists `lzw_flowrun` as a missing dependency of itself, and import into a new environment fails. Before releasing, set the table's root component to `behavior="0"` in `solution.xml` (`src/Other/Solution.xml`) and remove that self-dependency from `MissingDependencies`. The packages in `release/` already have this change.

## Known limitations

- The run details call uses `api.flow.microsoft.com/.../runs/{id}?api-version=2016-11-01`, which Microsoft does not document.
- FlowRun ingestion is not 100% lossless, so a small number of runs may never be logged.
- Runs whose logging fails are listed in the failed run's error message; the watermark moves past them.
