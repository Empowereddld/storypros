-- Age is supplied by the sharing form in whole years. Never query a profile
-- or infer an age for a submission made under the original privacy notice.
-- Lock in the same order as the worker when changing the worksheet format.
LOCK TABLE family_reporting.health IN EXCLUSIVE MODE;
ALTER TABLE family_reporting.inbox ADD COLUMN IF NOT EXISTS age_years smallint
  CHECK (age_years BETWEEN 5 AND 12);
--> statement-breakpoint
-- Share the original validation and retry rules between both form versions.
CREATE OR REPLACE FUNCTION family_reporting.enqueue(
  p_receipt uuid, p_country text, p_diagnoses text[], p_sources text[], p_other text, p_age integer
) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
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
  IF (p_age IS NOT NULL AND p_age NOT BETWEEN 5 AND 12)
    OR region IS NULL OR p_receipt IS NULL OR substring(p_receipt::text,15,1) <> '4'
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
    INSERT INTO family_reporting.inbox(country, diagnoses, sources, other_source, age_years)
      VALUES (region, p_diagnoses, p_sources, other_answer, p_age);
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION family_reporting.enqueue(uuid,text,text[],text[],text,integer)
  FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
-- The earlier web app can keep submitting the original three answers until
-- people reload. That endpoint cannot attach an age, even after this upgrade.
CREATE OR REPLACE FUNCTION public.submit_storypros_family_answers(
  p_receipt uuid, p_country text, p_diagnoses text[], p_sources text[], p_other text
) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT family_reporting.enqueue(p_receipt,p_country,p_diagnoses,p_sources,p_other,NULL)
$$;
CREATE OR REPLACE FUNCTION public.submit_storypros_family_answers_with_age(
  p_receipt uuid, p_country text, p_diagnoses text[], p_sources text[], p_other text, p_age integer
) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN p_age BETWEEN 5 AND 12
    THEN family_reporting.enqueue(p_receipt,p_country,p_diagnoses,p_sources,p_other,p_age)
    ELSE false END
$$;
REVOKE ALL ON FUNCTION public.submit_storypros_family_answers_with_age(uuid,text,text[],text[],text,integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_storypros_family_answers_with_age(uuid,text,text[],text[],text,integer)
  TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION family_reporting.make_book(rows_xml text, n integer)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SET search_path = '' AS $$
  SELECT family_reporting.pack(ARRAY[
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
      <dimension ref="A1:E' || (n+2) || '"/>
      <sheetViews><sheetView showGridLines="0" workbookViewId="0">
        <pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/>
        <selection pane="bottomLeft" activeCell="A3" sqref="A3"/>
      </sheetView></sheetViews>
      <sheetFormatPr defaultRowHeight="24"/>
      <cols><col min="1" max="1" width="27" customWidth="1"/>
        <col min="2" max="2" width="17" customWidth="1"/>
        <col min="3" max="3" width="48" customWidth="1"/>
        <col min="4" max="4" width="39" customWidth="1"/>
        <col min="5" max="5" width="34" customWidth="1"/></cols>
      <sheetData><row r="1" ht="38" customHeight="1">'
      || family_reporting.cell('A1',1,'Story Pros    /    Family responses') ||
      '</row><row r="2" ht="30" customHeight="1">'
      || family_reporting.cell('A2',2,'Country')
      || family_reporting.cell('B2',2,'Age (years)')
      || family_reporting.cell('C2',2,'Diagnosis selections')
      || family_reporting.cell('D2',2,'How they heard about Story Pros')
      || family_reporting.cell('E2',2,'Other source (optional)')
      || '</row><!--responses-->' || rows_xml || '<!--end--></sheetData>
        <autoFilter ref="A2:E' || (n+2) || '"/>
        <mergeCells count="1"><mergeCell ref="A1:E1"/></mergeCells>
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
      <cellXfs count="7">
        <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
        <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
        <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
        <xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
        <xf numFmtId="49" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
        <xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
        <xf numFmtId="1" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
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
        || '<c r="B' || r || '" s="' || (5+r%2) || '">'
        || coalesce('<v>' || age_years || '</v>', '') || '</c>'
        || family_reporting.cell('C'||r,3+r%2,array_to_string(diagnoses,chr(10)))
        || family_reporting.cell('D'||r,3+r%2,array_to_string(sources,chr(10)))
        || family_reporting.cell('E'||r,3+r%2,other_source)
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
-- Rebuild the downloadable header immediately. Preserve any legacy worksheet
-- rows by moving B:D to C:E, leaving age blank. Cell values are XML-escaped.
DO $$
DECLARE
  book family_reporting.books%ROWTYPE;
  prefix constant bytea := convert_to('<!--responses-->','UTF8');
  suffix constant bytea := convert_to('<!--end-->','UTF8');
  first_byte integer;
  last_byte integer;
  rows_xml text;
BEGIN
  FOR book IN SELECT * FROM family_reporting.books FOR UPDATE LOOP
    CONTINUE WHEN position(convert_to('<dimension ref="A1:E','UTF8') IN book.file_bytes) > 0;
    first_byte := position(prefix IN book.file_bytes);
    last_byte := position(suffix IN book.file_bytes);
    IF first_byte = 0 OR last_byte < first_byte + length(prefix)
       OR position(convert_to('<dimension ref="A1:D','UTF8') IN book.file_bytes) = 0 THEN
      RAISE EXCEPTION 'Unexpected workbook layout';
    END IF;
    rows_xml := convert_from(substring(book.file_bytes FROM first_byte + length(prefix)
      FOR last_byte-first_byte-length(prefix)), 'UTF8');
    IF regexp_count(rows_xml, '<row ') <> book.responses THEN
      RAISE EXCEPTION 'Workbook row count mismatch';
    END IF;
    rows_xml := replace(replace(replace(rows_xml, '<c r="D', '<c r="E'),
      '<c r="C', '<c r="D'), '<c r="B', '<c r="C');
    UPDATE family_reporting.books
      SET file_bytes = family_reporting.make_book(rows_xml, book.responses)
      WHERE volume = book.volume;
  END LOOP;
END $$;
NOTIFY pgrst, 'reload schema';
