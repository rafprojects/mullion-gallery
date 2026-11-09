<?php
/**
 * P81-E: the table definitions say what the tables already are, so running one again changes nothing.
 *
 * dbDelta() reads a column's type as the word after the column name and one space. The definitions aligned their
 * types with extra spaces, so dbDelta read every type as empty and issued `ALTER TABLE ... CHANGE COLUMN` for each of
 * about sixty columns on every run: on a site, at each version bump, on the request that runs the upgrade; in this
 * suite, on every test that reran the upgrade, which slowed the full run to over an hour. With that fixed, MariaDB
 * still differed on `BIGINT UNSIGNED`: it reports `bigint(20) unsigned`, and dbDelta ignores a missing display width
 * only on MySQL 8.0.17 and later, so the definitions give it.
 *
 * @package Mullion
 */

class Mullion_P81E_Schema_Test extends WP_UnitTestCase {

    private const CREATORS = [
        'maybe_create_analytics_table',
        'maybe_create_media_refs_table',
        'maybe_create_access_requests_table',
        'maybe_create_audit_log_table',
        'maybe_create_assets_table',
        'maybe_create_spaces_table',
        'maybe_create_space_library_assoc_table',
    ];

    private function create(string $method): void {
        $reflection = new ReflectionMethod('Mullion_DB', $method);
        $reflection->setAccessible(true);
        $reflection->invoke(null);
    }

    public function test_running_each_table_definition_again_alters_nothing() {
        foreach (self::CREATORS as $method) {
            $this->create($method);
        }

        $altered = [];
        $record  = function ($query) use (&$altered) {
            if (preg_match('/^\s*ALTER\s+TABLE/i', (string) $query)) {
                $altered[] = preg_replace('/\s+/', ' ', trim((string) $query));
            }
            return $query;
        };
        add_filter('query', $record);
        foreach (self::CREATORS as $method) {
            $this->create($method);
        }
        remove_filter('query', $record);

        $this->assertSame([], $altered, 'A table definition that matches its table must not alter it.');
    }

    public function test_each_column_in_a_table_definition_is_written_as_dbdelta_reads_it() {
        $source = file_get_contents(MULLION_PLUGIN_DIR . 'includes/class-mullion-db.php');
        preg_match_all('/CREATE TABLE \{\$table\} \((.*?)\)(?: ENGINE=InnoDB)? \{\$charset/s', $source, $blocks);
        $this->assertCount(count(self::CREATORS), $blocks[1], 'every definition is read');
        foreach ($blocks[1] as $block) {
            foreach (preg_split('/\n/', $block) as $line) {
                $this->assertDoesNotMatchRegularExpression('/^\s+[a-z_][a-z0-9_]*  +[A-Z]/', $line, "dbDelta reads one space: {$line}");
                // MariaDB reports an integer's display width, and dbDelta compares it there.
                $this->assertDoesNotMatchRegularExpression('/^\s+[a-z_][a-z0-9_]* (TINY|SMALL|MEDIUM|BIG)?INT\b(?!\()/i', $line, "give the width: {$line}");
            }
        }
    }
}
