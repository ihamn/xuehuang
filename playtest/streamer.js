// Never attach stale loads. Dispose geometry/materials/textures on cancel and return.
export class ExteriorStream {
  constructor({load,attach,dispose}) {Object.assign(this,{load,attach,dispose});this.epoch=0;this.current=null;}
  async request(progress) {
    const epoch=++this.epoch;
    const object=await this.load(progress);
    if(epoch!==this.epoch) {this.dispose(object);return false;}
    if(this.current)this.dispose(this.current);
    this.current=object;this.attach(object);return true;
  }
  unload() {this.epoch++;if(this.current)this.dispose(this.current);this.current=null;}
}
