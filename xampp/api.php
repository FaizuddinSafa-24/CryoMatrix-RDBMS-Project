<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function rejectRequest(string $message): void { throw new DomainException($message); }
function query(PDO $db, string $sql, array $args=[]): PDOStatement {
    $stmt = $db->prepare($sql);
    $stmt->execute($args);
    return $stmt;
}
function snapshot(PDO $db, int $actor): array {
    $sql = [
        'specimens' => 'SELECT s.specimen_id, s.slot_id, v.* FROM vw_deidentified_specimens v JOIN SPECIMEN s ON s.vial_barcode=v.vial_barcode ORDER BY s.specimen_id',
        'dewars' => 'SELECT * FROM DEWAR ORDER BY dewar_id',
        'slots' => 'SELECT * FROM STORAGE_SLOT ORDER BY slot_id',
        'researchers' => 'SELECT * FROM RESEARCHER ORDER BY researcher_id',
        'protocols' => 'SELECT * FROM CLINICAL_PROTOCOL ORDER BY protocol_id',
        'custody' => 'SELECT * FROM CUSTODY_LOG ORDER BY custody_id',
        'temperatures' => 'SELECT * FROM TEMPERATURE_LOG ORDER BY temp_log_id'
    ];
    $db->beginTransaction();
    $state=['actor'=>$actor];
    foreach($sql as $key=>$q) {
        $state[$key]=query($db,$q)->fetchAll();
        foreach($state[$key] as &$row) {
            foreach($row as $field=>&$value) {
                if ($value!==null && (substr($field,-3)==='_id' || in_array($field,['donor_birth_year','passage_number','freeze_thaw_count'],true))) $value=(int)$value;
                if ($value!==null && in_array($field,['max_safe_temp_c','min_safe_temp_c','recorded_temp_c','concentration_ng_ul'],true)) $value=(float)$value;
            }
            unset($value);
        }
        unset($row);
    }
    $db->commit();
    return $state;
}
// CLINICAL_PROTOCOL create / update / delete (direct DML on one table).
function changeProtocol(PDO $db,array $p,string $op): string {
    $statuses=['APPROVED','UNDER_REVIEW','SUSPENDED','EXPIRED'];
    if ($op!=='protocol_create') {
        $id=(int)($p['protocol_id']??0);
        $old=query($db,'SELECT * FROM CLINICAL_PROTOCOL WHERE protocol_id=? FOR UPDATE',[$id])->fetch();
        if (!$old) rejectRequest('This protocol no longer exists. Refresh the workspace.');
    }
    if ($op==='protocol_delete') {
        if ((int)query($db,'SELECT COUNT(*) FROM CUSTODY_LOG WHERE protocol_id=?',[$id])->fetchColumn()>0)
            rejectRequest('This protocol is referenced by custody records and cannot be deleted. Change its status instead.');
        query($db,'DELETE FROM CLINICAL_PROTOCOL WHERE protocol_id=?',[$id]);
        return $old['protocol_code'].' deleted.';
    }
    $code=strtoupper(trim((string)($p['protocol_code']??'')));
    if (!preg_match('/^[A-Z0-9][A-Z0-9-]{0,29}$/D',$code)) rejectRequest('Use 1–30 letters, numbers or hyphens for the protocol code.');
    $status=$p['approval_status']??'';
    if (!in_array($status,$statuses,true)) rejectRequest('Choose an approval status.');
    if (query($db,'SELECT COUNT(*) FROM CLINICAL_PROTOCOL WHERE protocol_code=? AND protocol_id<>?',[$code,$id??0])->fetchColumn()>0)
        rejectRequest('Another protocol already uses this code.');
    if ($op==='protocol_create') {
        query($db,'INSERT INTO CLINICAL_PROTOCOL (protocol_code,approval_status) VALUES (?,?)',[$code,$status]);
        return $code.' created.';
    }
    query($db,'UPDATE CLINICAL_PROTOCOL SET protocol_code=?, approval_status=? WHERE protocol_id=?',[$code,$status,$id]);
    return $code.' updated.';
}
function applyChange(PDO $db,array $p,int $actor): string {
    $db->beginTransaction();
    if (query($db,'SELECT clearance_status FROM RESEARCHER WHERE researcher_id=? FOR UPDATE',[$actor])->fetchColumn()!=='CLEARED') rejectRequest('This researcher does not hold clearance.');
    $op=$p['op']??'';
    if (in_array($op,['protocol_create','protocol_update','protocol_delete'],true)) {
        $message=changeProtocol($db,$p,$op);
        $db->commit();
        return $message;
    }
    if ($op==='temperature') {
        $dw=query($db,'SELECT * FROM DEWAR WHERE dewar_id=? FOR UPDATE',[$p['dewar_id']??0])->fetch();
        $temp=$p['temperature']??null;
        if (!$dw || !is_numeric($temp) || $temp < -273.15 || $temp > 9999.99) rejectRequest('Choose a dewar and enter a valid temperature.');
        $temp=round((float)$temp,2);
        query($db,'INSERT INTO TEMPERATURE_LOG (dewar_id,recorded_temp_c) VALUES (?,?)',[$dw['dewar_id'],$temp]);
        $message=($temp<$dw['min_safe_temp_c']||$temp>$dw['max_safe_temp_c'])?'Excursion recorded. Viable vials in this dewar were quarantined.':'Reading recorded within range.';
    } else {
        $protocol=$p['protocol_id']??0;
        if (query($db,'SELECT approval_status FROM CLINICAL_PROTOCOL WHERE protocol_id=? FOR UPDATE',[$protocol])->fetchColumn()!=='APPROVED') rejectRequest('Choose an approved protocol.');
        $target=$p['slot_id']??0;
        if (($p['op']??'')==='register') {
            $ref=query($db,'SELECT donor_id FROM SPECIMEN WHERE specimen_id=?',[$p['reference']??0])->fetchColumn();
            if (!$ref || query($db,'SELECT consent_status FROM DONOR WHERE donor_id=? FOR UPDATE',[$ref])->fetchColumn()!=='GRANTED') rejectRequest('A reference vial with granted donor consent is required.');
            $barcode=strtoupper(trim((string)($p['barcode']??'')));
            if (!preg_match('/^[A-Z0-9][A-Z0-9-]{0,29}$/D',$barcode)) rejectRequest('Check the vial barcode.');
            $type=$p['type']??'';
            $subtypes=['GENOMIC_DNA'=>['GENOMIC_DNA','concentration_ng_ul'],'CRYO_PLASMA'=>['CRYO_PLASMA','anticoagulant_type'],'TISSUE_CULTURE'=>['TISSUE_CULTURE','passage_number']];
            if (!isset($subtypes[$type])) rejectRequest('Choose a specimen type.');
            $sub=$p['subtype']??'';
            if ($type==='GENOMIC_DNA' && (!is_numeric($sub)||$sub<=0||$sub>999999.99)) rejectRequest('Check the DNA concentration.');
            if ($type==='CRYO_PLASMA' && !in_array($sub,['EDTA','HEPARIN','CITRATE','ACD'],true)) rejectRequest('Choose an anticoagulant.');
            if ($type==='TISSUE_CULTURE' && (filter_var($sub,FILTER_VALIDATE_INT)===false||$sub<1||$sub>200)) rejectRequest('Passage must be from 1 to 200.');
            $date=$p['expiration']??'';
            $parsed=DateTimeImmutable::createFromFormat('!Y-m-d',$date);
            if (!$parsed || $parsed->format('Y-m-d')!==$date) rejectRequest('Enter a valid expiration date.');
            if (!query($db,'SELECT slot_id FROM STORAGE_SLOT WHERE slot_id=? FOR UPDATE',[$target])->fetchColumn()) rejectRequest('Choose a storage slot.');
            // One transaction includes the initial custody event. The supplied
            // registration procedure commits before that event, so use its DML here.
            query($db,'INSERT INTO SPECIMEN (vial_barcode,donor_id,slot_id,specimen_type,expiration_date) VALUES (?,?,?,?,?)',[$barcode,$ref,$target,$type,$date]);
            $id=(int)$db->lastInsertId();
            [$table,$column]=$subtypes[$type];
            query($db,"INSERT INTO $table (specimen_id,$column) VALUES (?,?)",[$id,$sub]);
            $action='DEPOSIT';
            $message=$barcode.' registered and deposited.';
        } elseif (($p['op']??'')==='custody') {
            $id=(int)($p['specimen_id']??0);
            $v=query($db,'SELECT * FROM SPECIMEN WHERE specimen_id=? FOR UPDATE',[$id])->fetch();
            $action=$p['action']??'';
            if (!$v || $v['quality_status']==='DISCARDED' || (int)$v['slot_id']!==(int)($p['source']??0)) rejectRequest('The vial state changed. Refresh the workspace.');
            $allowed=$v['slot_id']===null?['RETURN','DISPOSE']:['RETRIEVE','TRANSFER','DISPOSE'];
            if (!in_array($action,$allowed,true)) rejectRequest('Choose an action available for this vial.');
            if ($action==='RETRIEVE') $target=$v['slot_id'];
            elseif ($action==='DISPOSE') {
                // The log records where the vial was last held; a checked-out
                // vial uses the slot of its most recent custody event.
                $target=$v['slot_id'] ?? query($db,'SELECT slot_id FROM CUSTODY_LOG WHERE specimen_id=? ORDER BY logged_at DESC, custody_id DESC LIMIT 1',[$id])->fetchColumn();
                if (!$target) rejectRequest('No previous location is recorded for this vial.');
            }
            elseif ((int)$target===(int)$v['slot_id']) rejectRequest('Choose a different destination.');
            $message='Custody event recorded for '.$v['vial_barcode'].'.';
        } else rejectRequest('Unknown operation.');
        $stmt=query($db,'CALL sp_log_custody(?,?,?,?,?)',[$id,$actor,$protocol,$target,$action]);
        $stmt->closeCursor();
    }
    $db->commit();
    return $message;
}
try {
    // REMOTE_USER must be set by Apache authentication, never by a client header.
    $identity=$_SERVER['REMOTE_USER']??'';
    if (!preg_match('/^cryo-([1-9][0-9]*)$/D',$identity,$match)) {
        http_response_code(403); rejectRequest('Configure Apache authentication and sign in with a researcher account.');
    }
    $actor=(int)$match[1];
    $user=getenv('CRYO_DB_USER');
    if (!$user) {http_response_code(503);rejectRequest('Configure the XAMPP database connection.');}
    $db=new PDO(getenv('CRYO_DSN')?:'mysql:host=127.0.0.1;dbname=cryo_biobank;charset=utf8mb4',$user,getenv('CRYO_DB_PASSWORD')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
    if (!query($db,'SELECT researcher_id FROM RESEARCHER WHERE researcher_id=?',[$actor])->fetchColumn()){http_response_code(403);rejectRequest('This account has no researcher record.');}
    $method=$_SERVER['REQUEST_METHOD'];
    $message='';
    if ($method==='POST') {
        if (($_SERVER['HTTP_X_CRYO_REQUEST']??'')!=='workspace' || strpos($_SERVER['CONTENT_TYPE']??'','application/json')!==0) rejectRequest('Invalid request format.');
        $input=json_decode(file_get_contents('php://input'),true);
        if (!is_array($input)) rejectRequest('Invalid request data.');
        $message=applyChange($db,$input,$actor);
    } elseif ($method!=='GET'){http_response_code(405);rejectRequest('Unsupported request method.');}
    echo json_encode(['state'=>snapshot($db,$actor),'message'=>$message],JSON_THROW_ON_ERROR);
} catch(Throwable $e) {
    if(isset($db) && $db->inTransaction()) $db->rollBack();
    if($e instanceof DomainException){
        if(http_response_code()<400) http_response_code(422);
        $message=$e->getMessage();
    } elseif($e instanceof PDOException && in_array((string)$e->getCode(),['23000','45000','40001','22003'],true)){
        http_response_code(409);$message='The database rejected this change. Check the barcode, available slot, clearance, and lifecycle limits.';
    } else {http_response_code(503);$message='Database unavailable. Check the local XAMPP configuration.';error_log($e->getMessage());}
    echo json_encode(['error'=>$message]);
}
