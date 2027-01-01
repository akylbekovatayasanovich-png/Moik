let dial;
export function build({scene,THREE:T}) {
 dial=new T.Group(); scene.add(dial);
 const paint=new T.MeshBasicMaterial({color:0xffab32});
 dial.add(new T.Mesh(new T.TorusGeometry(.84,.045,10,64),paint));
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,b=new T.Mesh(new T.BoxGeometry(.045,.14,.05),paint);
  b.position.set(.68*Math.sin(a),.68*Math.cos(a),0); b.rotation.z=-a;dial.add(b);
 }
 for(const [a,l] of [[-.7,.55],[1.2,.4]]){
  const b=new T.Mesh(new T.BoxGeometry(.06,l,.06),paint);
  b.rotation.z=a;b.position.set(-Math.sin(a)*l/2,Math.cos(a)*l/2,.01);dial.add(b);
 }
}
export function frame(t){dial.position.set(1.86,2.24+.12*Math.sin(t*3),1.6);dial.rotation.z=t*.22;}
