# Flow Run History Logger

Logs Dataverse-triggered cloud flow runs as **Flow Run** activities (`lzw_flowrun`) linked to the row that triggered them, so run history can be seen on the record in a model-driven app.

It reads the system **FlowRun** table (cloud flow run history in Dataverse) every hour, so the flows being monitored need no changes.

## Install

| File | Use |
|---|---|
| `release/FlowRunHistoryLogger_1_0_4_0_managed.zip` | Test and production environments |
| `release/FlowRunHistoryLogger_1_0_4_0.zip` | Development environments (unmanaged) |
| `src/` | Unpacked source (`pac solution pack --zipfile <zip> --folder src`) |

1. Import the solution (make.powerapps.com > Solutions > Import).
2. When prompted, create or select connections for the two connection references:
   - **Microsoft Dataverse** (`lzw_MicrosoftDataverse`)
   - **HTTP with Microsoft Entra ID (preauthorized)** (`lzw_HTTPwithMicrosoftEntraIDpreauthorized`). The flow calls `https://api.flow.microsoft.com`, so the connection's base resource URL must be that host.
3. Turn on the flow **Flow Run History Logger - Scheduled**.
4. Add the Flow Run activity to the timeline, or a subgrid using the **Flow Runs (Regarding Subgrid)** view, on the forms of the tables your flows trigger on.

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

1. Use the **Flow Runs (Record Subgrid)** view that ships with the solution, or create your own.
2. Add a new tab to the table's main form. Name the tab `tab_flowruns` and give it a subgrid named `FlowRuns` that targets **Flow Run** with that view, showing **All records** (no relationship).
3. Add `samples/FlowRunSubgridFilter.js` as a web resource. Register `FlowRunSubgrid.onLoad` on the form's OnLoad event with **Pass execution context** ticked.

The script filters the subgrid with `lzw_triggertable` = the form's table and `lzw_triggerrecordid` = the row's ID, using `setFilterXml`. `setFilterXml` is **not** part of the documented Client API, so it may stop working after a platform update. The tab is hidden while a new row is being created.

## Dependencies

The only external dependency is the system **FlowRun** table (solution `MicrosoftFlowExtensionsOnline` 1.10.22.2 or later), which ships with Power Automate in Dataverse environments.

The Flow Run table is in the solution with all its subcomponents. The export therefore includes Regarding relationships to activity-enabled tables in the development environment (for example `adx_*`, `mspp_*` and other custom tables). On import, Dataverse skips the relationships whose tables don't exist in the target and creates Regarding for the target's own activity-enabled tables.

Tested in a separate environment: the managed package installs into an environment without the solution, and upgrades from 1.0.3.0, with no missing dependencies.

## Retention (bulk delete job)

System FlowRun rows expire after their time to live (28 days by default), but Flow Run activities do not, so the table keeps growing. Set up a recurring bulk delete job to remove old rows:

1. Power Platform admin centre > **Manage** > **Environments** > select the environment > **Settings** > **Data management** > **Bulk deletion** > **New**.
2. In the Bulk Deletion Wizard, search for **Custom Flow Run** where **Actual Start** is **Older Than X Months** (for example 6 or 12).
3. Set it to recur, for example every 30 days. Consider **Permanent deletion**: it's faster, but the deleted records can't be restored.

Bulk delete jobs are solution-aware (**Add existing** > **More** > **Other** > **Data Life Cycle Config**), but an imported job runs immediately, so this solution does not include one.

[Microsoft Learn: Remove a large amount of specific, targeted data with bulk deletion](https://learn.microsoft.com/power-platform/admin/delete-bulk-records)

> Blog note: cover this retention job in the blog post.

## Known limitations

- The run details call uses `api.flow.microsoft.com/.../runs/{id}?api-version=2016-11-01`, which Microsoft does not document.
- FlowRun ingestion is not 100% lossless, so a small number of runs may never be logged.
- Runs whose logging fails are listed in the failed run's error message; the watermark moves past them.
