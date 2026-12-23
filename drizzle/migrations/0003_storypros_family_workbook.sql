-- Family onboarding survey. No foreign keys to application tables, child/account
-- identifiers or submission timestamps. Only the workbook survives a successful drain.
CREATE EXTENSION IF NOT EXISTS pg_cron;
--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS family_reporting;
REVOKE ALL ON SCHEMA family_reporting FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS family_reporting.inbox (
  country text NOT NULL,
  diagnoses text[] NOT NULL,
  sources text[] NOT NULL,
  other_source text NOT NULL
);
-- Retry tokens are generated afresh for each form. They cannot be joined to answers.
CREATE TABLE IF NOT EXISTS family_reporting.receipts (
  token uuid PRIMARY KEY,
  expires_on date NOT NULL DEFAULT (current_date + 2)
);
CREATE TABLE IF NOT EXISTS family_reporting.books (
  volume integer PRIMARY KEY,
  file_bytes bytea NOT NULL,
  responses integer NOT NULL CHECK (responses BETWEEN 0 AND 2000)
);
CREATE TABLE IF NOT EXISTS family_reporting.health (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  last_check timestamptz
);
INSERT INTO family_reporting.health DEFAULT VALUES ON CONFLICT DO NOTHING;
ALTER TABLE family_reporting.inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_reporting.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_reporting.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_reporting.health ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA family_reporting FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
-- Sign-in is used only as an admission check. There is deliberately no profile
-- argument. Accept only predefined choices and one short, plain-text source.
CREATE OR REPLACE FUNCTION public.submit_storypros_family_answers(
  p_receipt uuid, p_country text, p_diagnoses text[], p_sources text[], p_other text
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  region text;
  other_answer text := btrim(coalesce(p_other, ''));
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
    AND email_confirmed_at IS NOT NULL AND deleted_at IS NULL AND NOT coalesce(is_anonymous, false)
    AND (banned_until IS NULL OR banned_until <= now())) THEN
    RETURN false;
  END IF;
  -- ISO codes match the setup selector. Use stable English names in the report.
  region := $countries${"AD":"Andorra",
"AE":"United Arab Emirates",
"AF":"Afghanistan",
"AG":"Antigua & Barbuda",
"AI":"Anguilla",
"AL":"Albania",
"AM":"Armenia",
"AO":"Angola",
"AQ":"Antarctica",
"AR":"Argentina",
"AS":"American Samoa",
"AT":"Austria",
"AU":"Australia",
"AW":"Aruba",
"AX":"Åland Islands",
"AZ":"Azerbaijan",
"BA":"Bosnia & Herzegovina",
"BB":"Barbados",
"BD":"Bangladesh",
"BE":"Belgium",
"BF":"Burkina Faso",
"BG":"Bulgaria",
"BH":"Bahrain",
"BI":"Burundi",
"BJ":"Benin",
"BL":"St. Barthélemy",
"BM":"Bermuda",
"BN":"Brunei",
"BO":"Bolivia",
"BQ":"Caribbean Netherlands",
"BR":"Brazil",
"BS":"Bahamas",
"BT":"Bhutan",
"BV":"Bouvet Island",
"BW":"Botswana",
"BY":"Belarus",
"BZ":"Belize",
"CA":"Canada",
"CC":"Cocos (Keeling) Islands",
"CD":"Congo - Kinshasa",
"CF":"Central African Republic",
"CG":"Congo - Brazzaville",
"CH":"Switzerland",
"CI":"Côte d’Ivoire",
"CK":"Cook Islands",
"CL":"Chile",
"CM":"Cameroon",
"CN":"China",
"CO":"Colombia",
"CR":"Costa Rica",
"CU":"Cuba",
"CV":"Cape Verde",
"CW":"Curaçao",
"CX":"Christmas Island",
"CY":"Cyprus",
"CZ":"Czechia",
"DE":"Germany",
"DJ":"Djibouti",
"DK":"Denmark",
"DM":"Dominica",
"DO":"Dominican Republic",
"DZ":"Algeria",
"EC":"Ecuador",
"EE":"Estonia",
"EG":"Egypt",
"EH":"Western Sahara",
"ER":"Eritrea",
"ES":"Spain",
"ET":"Ethiopia",
"FI":"Finland",
"FJ":"Fiji",
"FK":"Falkland Islands",
"FM":"Micronesia",
"FO":"Faroe Islands",
"FR":"France",
"GA":"Gabon",
"GB":"United Kingdom",
"GD":"Grenada",
"GE":"Georgia",
"GF":"French Guiana",
"GG":"Guernsey",
"GH":"Ghana",
"GI":"Gibraltar",
"GL":"Greenland",
"GM":"Gambia",
"GN":"Guinea",
"GP":"Guadeloupe",
"GQ":"Equatorial Guinea",
"GR":"Greece",
"GS":"South Georgia & South Sandwich Islands",
"GT":"Guatemala",
"GU":"Guam",
"GW":"Guinea-Bissau",
"GY":"Guyana",
"HK":"Hong Kong SAR China",
"HM":"Heard & McDonald Islands",
"HN":"Honduras",
"HR":"Croatia",
"HT":"Haiti",
"HU":"Hungary",
"ID":"Indonesia",
"IE":"Ireland",
"IL":"Israel",
"IM":"Isle of Man",
"IN":"India",
"IO":"British Indian Ocean Territory",
"IQ":"Iraq",
"IR":"Iran",
"IS":"Iceland",
"IT":"Italy",
"JE":"Jersey",
"JM":"Jamaica",
"JO":"Jordan",
"JP":"Japan",
"KE":"Kenya",
"KG":"Kyrgyzstan",
"KH":"Cambodia",
"KI":"Kiribati",
"KM":"Comoros",
"KN":"St. Kitts & Nevis",
"KP":"North Korea",
"KR":"South Korea",
"KW":"Kuwait",
"KY":"Cayman Islands",
"KZ":"Kazakhstan",
"LA":"Laos",
"LB":"Lebanon",
"LC":"St. Lucia",
"LI":"Liechtenstein",
"LK":"Sri Lanka",
"LR":"Liberia",
"LS":"Lesotho",
"LT":"Lithuania",
"LU":"Luxembourg",
"LV":"Latvia",
"LY":"Libya",
"MA":"Morocco",
"MC":"Monaco",
"MD":"Moldova",
"ME":"Montenegro",
"MF":"St. Martin",
"MG":"Madagascar",
"MH":"Marshall Islands",
"MK":"North Macedonia",
"ML":"Mali",
"MM":"Myanmar (Burma)",
"MN":"Mongolia",
"MO":"Macao SAR China",
"MP":"Northern Mariana Islands",
"MQ":"Martinique",
"MR":"Mauritania",
"MS":"Montserrat",
"MT":"Malta",
"MU":"Mauritius",
"MV":"Maldives",
"MW":"Malawi",
"MX":"Mexico",
"MY":"Malaysia",
"MZ":"Mozambique",
"NA":"Namibia",
"NC":"New Caledonia",
"NE":"Niger",
"NF":"Norfolk Island",
"NG":"Nigeria",
"NI":"Nicaragua",
"NL":"Netherlands",
"NO":"Norway",
"NP":"Nepal",
"NR":"Nauru",
"NU":"Niue",
"NZ":"New Zealand",
"OM":"Oman",
"PA":"Panama",
"PE":"Peru",
"PF":"French Polynesia",
"PG":"Papua New Guinea",
"PH":"Philippines",
"PK":"Pakistan",
"PL":"Poland",
"PM":"St. Pierre & Miquelon",
"PN":"Pitcairn Islands",
"PR":"Puerto Rico",
"PS":"Palestinian Territories",
"PT":"Portugal",
"PW":"Palau",
"PY":"Paraguay",
"QA":"Qatar",
"RE":"Réunion",
"RO":"Romania",
"RS":"Serbia",
"RU":"Russia",
"RW":"Rwanda",
"SA":"Saudi Arabia",
"SB":"Solomon Islands",
"SC":"Seychelles",
"SD":"Sudan",
"SE":"Sweden",
"SG":"Singapore",
"SH":"St. Helena",
"SI":"Slovenia",
"SJ":"Svalbard & Jan Mayen",
"SK":"Slovakia",
"SL":"Sierra Leone",
"SM":"San Marino",
"SN":"Senegal",
"SO":"Somalia",
"SR":"Suriname",
"SS":"South Sudan",
"ST":"São Tomé & Príncipe",
"SV":"El Salvador",
"SX":"Sint Maarten",
"SY":"Syria",
"SZ":"Eswatini",
"TC":"Turks & Caicos Islands",
"TD":"Chad",
"TF":"French Southern Territories",
"TG":"Togo",
"TH":"Thailand",
"TJ":"Tajikistan",
"TK":"Tokelau",
"TL":"Timor-Leste",
"TM":"Turkmenistan",
"TN":"Tunisia",
"TO":"Tonga",
"TR":"Türkiye",
"TT":"Trinidad & Tobago",
"TV":"Tuvalu",
"TW":"Taiwan",
"TZ":"Tanzania",
"UA":"Ukraine",
"UG":"Uganda",
"UM":"U.S. Outlying Islands",
"US":"United States",
"UY":"Uruguay",
"UZ":"Uzbekistan",
"VA":"Vatican City",
"VC":"St. Vincent & Grenadines",
"VE":"Venezuela",
"VG":"British Virgin Islands",
"VI":"U.S. Virgin Islands",
"VN":"Vietnam",
"VU":"Vanuatu",
"WF":"Wallis & Futuna",
"WS":"Samoa",
"XK":"Kosovo",
"YE":"Yemen",
"YT":"Mayotte",
"ZA":"South Africa",
"ZM":"Zambia",
"ZW":"Zimbabwe"}$countries$::jsonb ->> p_country;
  IF region IS NULL OR p_receipt IS NULL OR substring(p_receipt::text,15,1) <> '4'
    OR coalesce(cardinality(p_diagnoses),0) NOT BETWEEN 1 AND 11
    OR coalesce(cardinality(p_sources),0) NOT BETWEEN 1 AND 16
    OR array_ndims(p_diagnoses) <> 1 OR array_ndims(p_sources) <> 1
    OR NOT (p_diagnoses <@ ARRAY[
      'Developmental Language Disorder (DLD)', 'ADHD', 'Dyslexia',
      'Developmental Coordination Disorder (DCD)', 'Autism',
      'Another speech or language disorder', 'Another diagnosis',
      'No diagnosis at this time', 'Currently awaiting an assessment',
      'I’m unsure', 'Prefer not to answer'])
    OR NOT (p_sources <@ ARRAY[
      'Dan and Daria books', 'Dan and Daria music', 'Podcast', 'Free printables or resources',
      'Private Facebook group', 'Facebook page', 'YouTube channel', 'Instagram',
      'Friend or family member', 'Speech therapist or SLP', 'Teacher or school',
      'Empowered DLD website', 'Email newsletter', 'Google or another search',
      'I don’t remember', 'Other'])
    OR cardinality(p_diagnoses) <> (SELECT count(DISTINCT v) FROM unnest(p_diagnoses) v)
    OR cardinality(p_sources) <> (SELECT count(DISTINCT v) FROM unnest(p_sources) v)
    OR ('Prefer not to answer' = ANY(p_diagnoses) AND cardinality(p_diagnoses) > 1)
    OR (p_diagnoses && ARRAY['No diagnosis at this time','I’m unsure']
        AND cardinality(array_remove(p_diagnoses,'Currently awaiting an assessment')) > 1)
    OR ('I don’t remember' = ANY(p_sources) AND cardinality(p_sources) > 1)
    OR (other_answer <> '' AND NOT ('Other' = ANY(p_sources)))
    OR length(other_answer) > 80 OR other_answer ~* '[[:cntrl:]@]|https?://|www[.]|^[=+~-]|([0-9][^0-9]*){7}'
    OR strpos(other_answer,chr(65534)) > 0 OR strpos(other_answer,chr(65535)) > 0
  THEN RETURN false;
  END IF;

  INSERT INTO family_reporting.receipts(token) VALUES (p_receipt) ON CONFLICT DO NOTHING;
  IF FOUND THEN
    INSERT INTO family_reporting.inbox(country, diagnoses, sources, other_source)
      VALUES (region, p_diagnoses, p_sources, other_answer);
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_storypros_family_answers(uuid,text,text[],text[],text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_storypros_family_answers(uuid,text,text[],text[],text) TO authenticated;
--> statement-breakpoint
-- Standard uncompressed ZIP for the six Office Open XML parts. Keeping this
-- inside the scheduled transaction avoids a network transfer or an export key.
CREATE OR REPLACE FUNCTION family_reporting.le(n bigint, bytes integer)
RETURNS bytea LANGUAGE plpgsql IMMUTABLE STRICT SET search_path = '' AS $$
DECLARE
  result bytea := decode(repeat('00',bytes),'hex');
BEGIN
  FOR i IN 0..bytes-1 LOOP
    result := set_byte(result,i,((n >> (8*i)) & 255)::integer);
  END LOOP;
  RETURN result;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION family_reporting.pack(parts text[])
RETURNS bytea LANGUAGE plpgsql IMMUTABLE STRICT SET search_path = '' AS $$
DECLARE
  names constant text[] := ARRAY['xl/worksheets/sheet1.xml','[Content_Types].xml',
    '_rels/.rels','xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/styles.xml'];
  body bytea := ''::bytea;
  directory bytea := ''::bytea;
  filename bytea;
  payload bytea;
  header bytea;
  lut bigint[] := '{}';
  crc bigint;
  size_le bytea;
  entries bytea := family_reporting.le(cardinality(names),2);
BEGIN
  IF cardinality(parts) <> cardinality(names) THEN RAISE EXCEPTION 'Missing Excel part'; END IF;
  -- ZIP requires a CRC-32 checksum for each entry (PostgreSQL 17).
  FOR i IN 0..255 LOOP
    crc := i;
    FOR bit_index IN 1..8 LOOP
      crc := (crc >> 1) # CASE WHEN (crc & 1) = 1 THEN 3988292384 ELSE 0 END;
    END LOOP;
    lut := array_append(lut,crc);
  END LOOP;
  FOR part IN 1..cardinality(names) LOOP
    filename := convert_to(names[part],'UTF8');
    payload := convert_to(parts[part],'UTF8');
    size_le := family_reporting.le(length(payload),4);
    crc := 4294967295;
    FOR i IN 0..length(payload)-1 LOOP
      crc := (crc >> 8) # lut[1+((crc # get_byte(payload,i)::bigint) & 255)::int];
    END LOOP;
    header := decode('14000000000000002100','hex') || family_reporting.le(crc # 4294967295,4)
      || size_le || size_le || family_reporting.le(length(filename),2) || decode('0000','hex');
    directory := directory || decode('504b01021400','hex') || header
      || decode('00000000000000000000','hex') || family_reporting.le(length(body),4) || filename;
    body := body || decode('504b0304','hex') || header || filename || payload;
  END LOOP;
  RETURN body || directory || decode('504b050600000000','hex') || entries || entries
    || family_reporting.le(length(directory),4) || family_reporting.le(length(body),4)
    || decode('0000','hex');
END;
$$;
--> statement-breakpoint
-- Text cells only. Escape markup and Excel's literal _xNNNN_ sequences.
CREATE OR REPLACE FUNCTION family_reporting.cell(address text, style integer, val text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path = '' AS $$
  SELECT '<c r="' || address || '" s="' || style || '" t="inlineStr"><is><t xml:space="preserve">'
    || replace(replace(replace(regexp_replace(val, '_(?=[xX][0-9A-Fa-f]{4}_)', '_x005F_', 'g'),
       '&','&amp;'),'<','&lt;'),'>','&gt;') || '</t></is></c>'
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION family_reporting.make_book(rows_xml text, n integer)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SET search_path = '' AS $$
  SELECT family_reporting.pack(ARRAY[
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
      <dimension ref="A1:D' || (n+2) || '"/>
      <sheetViews><sheetView showGridLines="0" workbookViewId="0">
        <pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/>
        <selection pane="bottomLeft" activeCell="A3" sqref="A3"/>
      </sheetView></sheetViews>
      <sheetFormatPr defaultRowHeight="24"/>
      <cols><col min="1" max="1" width="27" customWidth="1"/>
        <col min="2" max="2" width="48" customWidth="1"/>
        <col min="3" max="3" width="39" customWidth="1"/>
        <col min="4" max="4" width="34" customWidth="1"/></cols>
      <sheetData><row r="1" ht="38" customHeight="1">'
      || family_reporting.cell('A1',1,'Story Pros    /    Family responses') ||
      '</row><row r="2" ht="30" customHeight="1">'
      || family_reporting.cell('A2',2,'Country')
      || family_reporting.cell('B2',2,'Diagnosis selections')
      || family_reporting.cell('C2',2,'How they heard about Story Pros')
      || family_reporting.cell('D2',2,'Other source (optional)')
      || '</row><!--responses-->' || rows_xml || '<!--end--></sheetData>
        <autoFilter ref="A2:D' || (n+2) || '"/>
        <mergeCells count="1"><mergeCell ref="A1:D1"/></mergeCells>
        <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
      </worksheet>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
      <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
    </Types>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
    </Relationships>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
      xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <bookViews><workbookView activeTab="0"/></bookViews>
      <sheets><sheet name="Family responses" sheetId="1" r:id="rId1"/></sheets>
    </workbook>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
      <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
    </Relationships>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
      <fonts count="3">
        <font><sz val="11"/><color rgb="FF302046"/><name val="Calibri"/></font>
        <font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
        <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
      </fonts>
      <fills count="5">
        <fill><patternFill patternType="none"/></fill>
        <fill><patternFill patternType="gray125"/></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FF321960"/></patternFill></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FF6235AE"/></patternFill></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FFF4F0FD"/></patternFill></fill>
      </fills>
      <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
      <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="5">
        <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
        <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
        <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
        <xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
        <xf numFmtId="49" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
      </cellXfs>
      <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
    </styleSheet>'
  ])
$$;
--> statement-breakpoint
-- The workbook is the sole report store. Its worksheet uses uncompressed ZIP
-- entries so previous rows can be reused without a duplicate table of answers.
-- Never ingest a user-supplied file. Refuse to overwrite an unexpected layout.
CREATE OR REPLACE FUNCTION family_reporting.flush()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  book family_reporting.books%ROWTYPE;
  prefix constant bytea := convert_to('<!--responses-->','UTF8');
  suffix constant bytea := convert_to('<!--end-->','UTF8');
  first_byte integer;
  last_byte integer;
  existing text;
  appended text;
  n integer;
BEGIN
  -- Serialize the job, including manual reruns. Any error rolls the drain back.
  UPDATE family_reporting.health SET last_check = clock_timestamp() WHERE singleton;
  DELETE FROM family_reporting.receipts WHERE expires_on <= current_date;
  SELECT * INTO book FROM family_reporting.books ORDER BY volume DESC LIMIT 1;
  IF NOT FOUND THEN
    INSERT INTO family_reporting.books VALUES (1,family_reporting.make_book('',0),0)
      RETURNING * INTO book;
  END IF;
  LOOP
    IF book.responses = 2000 THEN
      book.volume := book.volume + 1;
      book.responses := 0;
    END IF;
    -- Consume exactly this statement's snapshot. New arrivals cannot be
    -- accidentally removed by a later blanket delete. Shuffle within the batch.
    WITH drained AS (
      DELETE FROM family_reporting.inbox WHERE ctid IN
        (SELECT ctid FROM family_reporting.inbox LIMIT (2000 - book.responses))
        RETURNING *
    ), numbered AS (
      SELECT *, (book.responses + 2 + row_number() OVER (ORDER BY random()))::integer AS r
      FROM drained
    )
    SELECT count(*), string_agg(
      '<row r="' || r || '" ht="' ||
        (14 + 17 * greatest(cardinality(diagnoses), cardinality(sources),
          (length(country)+19)/20, (length(other_source)+22)/23)) || '" customHeight="1">'
        || family_reporting.cell('A'||r,3+r%2,country)
        || family_reporting.cell('B'||r,3+r%2,array_to_string(diagnoses,chr(10)))
        || family_reporting.cell('C'||r,3+r%2,array_to_string(sources,chr(10)))
        || family_reporting.cell('D'||r,3+r%2,other_source)
        || '</row>', '' ORDER BY r)
      INTO n, appended FROM numbered;
    EXIT WHEN n = 0;
    existing := '';
    IF book.responses > 0 THEN
      first_byte := position(prefix IN book.file_bytes);
      last_byte := position(suffix IN book.file_bytes);
      IF first_byte = 0 OR last_byte <= first_byte + length(prefix) THEN
        RAISE EXCEPTION 'Unexpected workbook layout';
      END IF;
      existing := convert_from(substring(book.file_bytes FROM first_byte + length(prefix)
        FOR last_byte-first_byte-length(prefix)),'UTF8');
      IF regexp_count(existing,'<row ') <> book.responses THEN
        RAISE EXCEPTION 'Workbook row count mismatch';
      END IF;
    END IF;
    book.responses := book.responses + n;
    book.file_bytes := family_reporting.make_book(existing || appended, book.responses);
    INSERT INTO family_reporting.books VALUES (book.volume,book.file_bytes,book.responses)
      ON CONFLICT (volume) DO UPDATE SET file_bytes = excluded.file_bytes, responses = excluded.responses;
    EXIT WHEN book.responses < 2000;
  END LOOP;
END;
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA family_reporting FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
-- Never trust a client role, profile field or JWT email. Check the current
-- confirmed primary email on the server for status AND every download.
CREATE OR REPLACE FUNCTION public.storypros_family_workbook(p_volume integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid()
    AND lower(email) = 'hello@empowereddld.com' AND email_confirmed_at IS NOT NULL
    AND deleted_at IS NULL AND NOT coalesce(is_anonymous,false)
    AND (banned_until IS NULL OR banned_until <= now())) THEN
    RETURN NULL;
  END IF;
  IF p_volume IS NOT NULL THEN
    RETURN (SELECT jsonb_build_object('file',encode(file_bytes,'base64'))
            FROM family_reporting.books WHERE volume = p_volume);
  END IF;
  RETURN jsonb_build_object(
    'lastCheck',(SELECT last_check FROM family_reporting.health WHERE singleton),
    'volumes',(SELECT jsonb_agg(jsonb_build_object('volume',volume,'rows',responses)
                 ORDER BY volume DESC) FROM family_reporting.books)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.storypros_family_workbook(integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.storypros_family_workbook(integer) TO authenticated;
--> statement-breakpoint
SELECT family_reporting.flush();
SELECT cron.schedule('storypros-family-workbook', '*/10 * * * *', 'SELECT family_reporting.flush()');
NOTIFY pgrst, 'reload schema';
