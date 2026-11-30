const extractToken =(authTokenHead?: string): string | null => {

    if(!authTokenHead) return null;

    const part = authTokenHead.trim().split(/\s+/);

    if(part.length === 1){
        return part[0];
    }

    if(part.length === 2 && part[0].toLowerCase() === 'bearer') {
        return part[1];
    }
    
    // returning null if this two format don't match
    return null;
}

export default extractToken