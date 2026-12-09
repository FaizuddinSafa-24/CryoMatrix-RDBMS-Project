# Run the database-backed workspace on XAMPP

The public demo is immediately usable from `docs/index.html`. For the MySQL demonstration, the PHP API uses the existing de-identified view, custody procedure, and database triggers. Apache supplies the authenticated researcher identity. A fresh local installation can use the steps below.

1. Copy the project folder to `C:/xampp/htdocs/cryomatrix`. Start Apache and MySQL. Enable PHP’s PDO MySQL extension if it is disabled.
2. Use the existing `cryo_biobank` schema if already imported. **For a fresh demo database only**, import the root SQL file in phpMyAdmin. Its opening statement drops any existing `cryo_biobank` database.
3. Create a local application database user. In phpMyAdmin’s SQL tab, replace the example password before running these grants.

   ```sql
   CREATE USER 'cryo_ui'@'localhost' IDENTIFIED BY 'replace-with-local-password';
   GRANT SELECT, INSERT, EXECUTE ON cryo_biobank.* TO 'cryo_ui'@'localhost';
   GRANT UPDATE, DELETE ON cryo_biobank.CLINICAL_PROTOCOL TO 'cryo_ui'@'localhost';
   ```

4. From a Windows command prompt, create the Apache password file outside the web root and enter a password when prompted.

   ```bat
   C:\xampp\apache\bin\htpasswd.exe -c C:\xampp\apache\conf\cryomatrix-users cryo-1
   ```

   The suffix maps to the primary key in RESEARCHER. In the supplied sample, `cryo-1` represents cleared researcher Dr. Ayesha Siddiqua. For additional researchers run the command without `-c` so the existing password file is preserved.

5. Append this directory block to the local Apache configuration, replacing the database password with the one from step 3. Keep the configuration outside the repository.

   ```apache
   <Directory "C:/xampp/htdocs/cryomatrix/xampp">
       AuthType Basic
       AuthName "CryoMatrix local lab"
       AuthUserFile "C:/xampp/apache/conf/cryomatrix-users"
       <RequireAll>
           Require local
           Require valid-user
       </RequireAll>
       SetEnv CRYO_DSN "mysql:host=localhost;dbname=cryo_biobank;charset=utf8mb4"
       SetEnv CRYO_DB_USER "cryo_ui"
       SetEnv CRYO_DB_PASSWORD "replace-with-local-password"
   </Directory>
   ```

6. Restart Apache and visit `http://localhost/cryomatrix/xampp/`. Sign in as `cryo-1`. The sidebar shows **MySQL workspace**. Selecting a different researcher in the client cannot change the server’s recorded actor.

## Operation details

- The database enforces unique barcodes and single-vial slots. New registrations insert the specimen, matching subtype, and initial deposit in one transaction. A reference vial links a new sample to an existing donor server-side without sending donor IDs to the browser.
- Custody changes lock the specimen, validate its current location and allowed transition, and call `sp_log_custody`. The existing triggers enforce clearance, protocol approval, and freeze-thaw updates. A discarded vial has no available custody actions.
- **Clinical protocols** is a full CRUD screen on `CLINICAL_PROTOCOL`: *New protocol* runs `INSERT`, *Edit* runs `UPDATE` (code and approval status), and *Delete* runs `DELETE`. A protocol referenced by `CUSTODY_LOG` cannot be deleted (the API checks first and the `fk_custody_protocol` foreign key is `ON DELETE RESTRICT`); change its status to Suspended or Expired instead. These are the only `UPDATE`/`DELETE` privileges the `cryo_ui` account needs.
- **Dispose** is a custody action available for any vial that is not already discarded. It calls `sp_log_custody` with `DISPOSE`; `trg_custody_after_insert` then sets the vial to `DISCARDED` and frees its slot. The vial row is kept (soft delete) so the append-only custody history stays complete.
- Inserting a thermal record runs `trg_temperature_excursion`. Previously quarantined and compromised specimens keep their existing quality. A later in-range reading does not release a vial from quarantine.
- The demonstration is intended for academic sample records on a local XAMPP installation. The static Pages version uses independent browser storage.

## Enable the developer SQL workbench

For the local academic sample, use a separate MariaDB account for typed SQL. It can perform SQL CRUD without sharing the application account. In phpMyAdmin, substitute a local password and run the following.

```sql
CREATE USER 'cryo_inspect'@'localhost' IDENTIFIED BY 'replace-with-inspection-password';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON cryo_biobank.* TO 'cryo_inspect'@'localhost';
```

Put these settings inside the Apache directory block above. `CRYO_SQL_DEVELOPER` is the Basic Auth login name created in step 4, while `CRYO_SQL_PASSWORD` is its login password. The `CRYO_SQL_DB_*` values are the separate database account. Restart Apache and open **Developer → SQL workbench**.

```apache
SetEnv CRYO_SQL_DEVELOPER "cryo-1"
SetEnv CRYO_SQL_DB_USER "cryo_inspect"
SetEnv CRYO_SQL_DB_PASSWORD "replace-with-inspection-password"
```

Try `SHOW CREATE TABLE SPECIMEN;`, `CALL sp_specimen_history('VB-DNA-0008');`, or `CALL sp_data_integrity_report();`. The schema explorer lists objects visible to the SQL account. MariaDB restricts trigger and routine definitions according to database privileges. The **SQL source** link opens all original definitions.

The SQL workbench requires Basic Auth and uses a database account with CRUD permissions, but not schema-administration privileges. Direct SQL can bypass application workflow checks; use only the academic sample database. A new out-of-range temperature reading still fires the database quarantine trigger. The browser SQL sandbox also supports writes and can be reset directly. Each SQL Run uses a new connection, so session variables and open transactions do not carry over between runs. Reload the operational dashboard after changing its database from the SQL editor.

## Railway deployment

Attach a Railway MySQL service to the PHP app. In the app service's Variables, use Railway's variable-reference picker to map `CRYO_DB_HOST`, `CRYO_DB_PORT`, `CRYO_DB_NAME`, `CRYO_DB_USER`, and `CRYO_DB_PASSWORD` to the MySQL service's `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, and `MYSQLPASSWORD`. Set `CRYO_DB_NAME` to the database that actually contains the CryoMatrix tables (the supplied SQL source creates `cryo_biobank`). The PHP connection also reads those `MYSQL*` names directly if Railway has exposed them to the app service. Do not commit credentials.

Set `CRYO_SQL_DEVELOPER` to the SQL workbench login name and `CRYO_SQL_PASSWORD` to its Basic Auth password. The container enables Basic Auth on `sql.php`; normal workspace CRUD continues through `api.php`. For a dedicated SQL database user, set `CRYO_SQL_DB_USER` and `CRYO_SQL_DB_PASSWORD` to that account and grant it `SELECT`, `INSERT`, `UPDATE`, `DELETE`, and `EXECUTE` on the application database, without schema-administration privileges. If these two values are unset, the workbench uses the app's `CRYO_DB_*` database credentials.

Import the tables, views, triggers, routines, and seed records into the configured database before using the app. The supplied SQL source drops and recreates `cryo_biobank`; do not run it unchanged against a populated database. The Schema explorer lists objects visible to the SQL account in the configured database. If it is empty, confirm that `CRYO_DB_NAME` names the imported database and the account has `SELECT` visibility. The Railway label reads **MySQL · Railway**; local XAMPP continues to read **MariaDB · XAMPP** by default.
