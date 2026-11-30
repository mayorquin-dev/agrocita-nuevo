select json_build_object(
 'columnas', (select json_agg(json_build_object('tabla',c.table_name,'columna',c.column_name,'tipo',
      case when c.data_type='character varying' then 'varchar('||c.character_maximum_length||')'
           when c.data_type='numeric' then 'numeric('||c.numeric_precision||','||c.numeric_scale||')'
           when c.data_type='timestamp with time zone' then 'timestamptz'
           when c.data_type='timestamp without time zone' then 'timestamp'
           when c.data_type='double precision' then 'float8'
           else c.data_type end,
      'nulo',c.is_nullable='YES','identidad',c.is_identity='YES','orden',c.ordinal_position) order by c.table_name,c.ordinal_position)
    from information_schema.columns c where c.table_schema='public' and c.table_name<>'__EFMigrationsHistory'),
 'pk', (select json_agg(json_build_object('tabla',tc.table_name,'columna',kcu.column_name))
    from information_schema.table_constraints tc join information_schema.key_column_usage kcu
      on tc.constraint_name=kcu.constraint_name and tc.table_schema=kcu.table_schema
    where tc.table_schema='public' and tc.constraint_type='PRIMARY KEY' and tc.table_name<>'__EFMigrationsHistory'),
 'fk', (select json_agg(json_build_object('tabla',cl.relname,'columna',a.attname,'ref_tabla',cr.relname,'ref_columna',ar.attname,'borrar',con.confdeltype))
    from pg_constraint con join pg_class cl on cl.oid=con.conrelid join pg_class cr on cr.oid=con.confrelid
    join pg_namespace n on n.oid=cl.relnamespace
    join pg_attribute a on a.attrelid=con.conrelid and a.attnum=con.conkey[1]
    join pg_attribute ar on ar.attrelid=con.confrelid and ar.attnum=con.confkey[1]
    where con.contype='f' and n.nspname='public'),
 'unicos', (select json_agg(json_build_object('tabla',t.relname,'indice',i.relname,'columnas',
      (select json_agg(a.attname order by k.ord) from unnest(ix.indkey) with ordinality k(attnum,ord) join pg_attribute a on a.attrelid=t.oid and a.attnum=k.attnum),
      'filtro', pg_get_expr(ix.indpred, ix.indrelid)))
    from pg_index ix join pg_class t on t.oid=ix.indrelid join pg_class i on i.oid=ix.indexrelid join pg_namespace n on n.oid=t.relnamespace
    where n.nspname='public' and ix.indisunique and not ix.indisprimary)
);
